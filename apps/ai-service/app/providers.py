"""Embedding and grounded RAG generation providers with deterministic local 1536-dim fallback."""

from __future__ import annotations

import hashlib
import math
import re
from collections import Counter

import httpx

from .config import EMBEDDING_DIMENSIONS, AiServiceSettings
from .schemas import ChatTurn, RagContextChunk

_TOKEN_RE = re.compile(r"[a-z0-9][a-z0-9_\-./]*", re.IGNORECASE)
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+|\n+")

_STOP_WORDS = frozenset(
    {
        "a",
        "an",
        "and",
        "are",
        "as",
        "at",
        "be",
        "by",
        "can",
        "do",
        "does",
        "for",
        "from",
        "has",
        "have",
        "how",
        "in",
        "into",
        "is",
        "it",
        "its",
        "of",
        "on",
        "or",
        "our",
        "that",
        "the",
        "their",
        "this",
        "to",
        "was",
        "were",
        "what",
        "when",
        "where",
        "which",
        "who",
        "why",
        "will",
        "with",
        "you",
        "your",
    }
)


def _stem_token(token: str) -> str:
    """Lightweight deterministic English suffix normalization for semantic overlap."""
    if len(token) <= 4:
        return token
    for suffix in ("ation", "ition", "ments", "ment", "ingly", "edly", "ing", "ies", "ers", "ed", "es", "s"):
        if token.endswith(suffix) and len(token) - len(suffix) >= 3:
            if suffix == "ies":
                return token[:-3] + "y"
            return token[: -len(suffix)]
    return token


def _normalize_vector(vec: list[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in vec))
    if norm <= 1e-12:
        fallback = [0.0] * EMBEDDING_DIMENSIONS
        fallback[0] = 1.0
        return fallback
    return [round(v / norm, 8) for v in vec]


def _accumulate_feature(vec: list[float], feature: str, weight: float) -> None:
    """Signed random projection (count-sketch / feature hashing) into R^1536."""
    digest = hashlib.blake2b(feature.encode("utf-8"), digest_size=24).digest()
    # Project each feature across 6 orthogonal coordinates with deterministic +/-1 signs
    for slot in range(6):
        offset = slot * 4
        raw = int.from_bytes(digest[offset : offset + 4], "little")
        idx = raw % EMBEDDING_DIMENSIONS
        sign = 1.0 if ((raw >> 16) & 1) == 0 else -1.0
        vec[idx] += sign * weight


def compute_local_deterministic_embedding(text: str) -> list[float]:
    """
    Deterministic 1536-dim semantic feature-hashed embedding.
    Preserves cosine similarity across shared vocabulary, stems, phrases, and character n-grams
    with zero external API calls or non-determinism.
    """
    normalized = text.strip().lower()
    vec = [0.0] * EMBEDDING_DIMENSIONS
    if not normalized:
        vec[0] = 1.0
        return vec

    raw_tokens = _TOKEN_RE.findall(normalized)
    if not raw_tokens:
        _accumulate_feature(vec, f"raw:{normalized[:128]}", 1.0)
        return _normalize_vector(vec)

    token_counts = Counter(raw_tokens)
    for token, count in token_counts.items():
        tf_weight = 1.0 + math.log1p(count)
        is_stop = token in _STOP_WORDS
        base_weight = 0.12 if is_stop else (1.35 if any(ch.isdigit() for ch in token) else 1.0)
        weight = tf_weight * base_weight

        _accumulate_feature(vec, f"tok:{token}", weight)

        stemmed = _stem_token(token)
        if stemmed != token and not is_stop:
            _accumulate_feature(vec, f"stem:{stemmed}", weight * 0.85)

        if not is_stop and len(token) >= 4:
            padded = f"<{token}>"
            for i in range(len(padded) - 3):
                _accumulate_feature(vec, f"c4:{padded[i : i + 4]}", weight * 0.22)

    content_stems = [_stem_token(tok) for tok in raw_tokens if tok not in _STOP_WORDS]
    for i in range(len(content_stems) - 1):
        bigram = f"bg:{content_stems[i]}_{content_stems[i + 1]}"
        _accumulate_feature(vec, bigram, 1.15)

    return _normalize_vector(vec)


async def generate_embeddings(
    texts: list[str],
    settings: AiServiceSettings,
) -> tuple[list[list[float]], str, str]:
    """Generate 1536-dim embeddings via configured external provider or deterministic local fallback."""
    provider = settings.active_provider

    if provider == "openai":
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(
                f"{settings.openai_base_url}/embeddings",
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.openai_embedding_model,
                    "input": texts,
                    "dimensions": EMBEDDING_DIMENSIONS,
                },
            )
            resp.raise_for_status()
            payload = resp.json()
            ordered = sorted(payload["data"], key=lambda item: item["index"])
            vectors = [_normalize_vector(list(item["embedding"])[:EMBEDDING_DIMENSIONS]) for item in ordered]
            return vectors, settings.openai_embedding_model, "openai"

    if provider == "gemini":
        vectors: list[list[float]] = []
        async with httpx.AsyncClient(timeout=25.0) as client:
            for text in texts:
                resp = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_embedding_model}:embedContent",
                    params={"key": settings.gemini_api_key},
                    json={
                        "model": f"models/{settings.gemini_embedding_model}",
                        "content": {"parts": [{"text": text}]},
                        "outputDimensionality": EMBEDDING_DIMENSIONS,
                    },
                )
                resp.raise_for_status()
                payload = resp.json()
                values = list(payload["embedding"]["values"])[:EMBEDDING_DIMENSIONS]
                if len(values) < EMBEDDING_DIMENSIONS:
                    values.extend([0.0] * (EMBEDDING_DIMENSIONS - len(values)))
                vectors.append(_normalize_vector(values))
        return vectors, settings.gemini_embedding_model, "gemini"

    vectors = [compute_local_deterministic_embedding(text) for text in texts]
    return vectors, "local-deterministic-hash-1536-v1", "local"


def _build_rag_system_prompt(contexts: list[RagContextChunk]) -> str:
    if not contexts:
        return (
            "You are ScientistShield's grounded RAG research assistant. "
            "No knowledge base documents matched the user's query for this tenant. "
            "Clearly inform the user that no matching documents were found in their workspace knowledge base "
            "and invite them to ingest relevant documents."
        )

    formatted_chunks = []
    for idx, ctx in enumerate(contexts, start=1):
        formatted_chunks.append(
            f"[Source {idx}] Title: {ctx.documentTitle} (Chunk #{ctx.chunkIndex}, similarity={ctx.similarity:.3f})\n"
            f"{ctx.content.strip()}"
        )

    joined_context = "\n\n---\n\n".join(formatted_chunks)
    return (
        "You are ScientistShield's grounded RAG research assistant. "
        "Answer the user's question strictly using the retrieved tenant knowledge chunks below. "
        "Cite sources inline using [Source N] notation. If the retrieved context does not contain "
        "sufficient evidence to answer part of the question, state that explicitly rather than guessing.\n\n"
        f"RETRIEVED CONTEXT:\n{joined_context}"
    )


def _generate_local_grounded_answer(query: str, contexts: list[RagContextChunk]) -> str:
    """Deterministic grounded RAG synthesizer used when no external LLM API key is configured."""
    if not contexts:
        return (
            "No matching knowledge chunks were found in your tenant's `ai` knowledge base for this query. "
            "Ingest a Markdown or plain-text document first, then ask questions grounded in its contents."
        )

    query_tokens = {
        _stem_token(tok)
        for tok in _TOKEN_RE.findall(query.lower())
        if tok not in _STOP_WORDS and len(tok) >= 2
    }

    scored_Passages: list[tuple[float, int, RagContextChunk, str]] = []
    for source_num, ctx in enumerate(contexts, start=1):
        raw_lines = [seg.strip() for seg in _SENTENCE_SPLIT_RE.split(ctx.content.strip()) if seg.strip()]
        if not raw_lines:
            continue
        for pos, sentence in enumerate(raw_lines):
            # Skip pure markdown headings with no body facts unless short & highly matching
            cleaned = sentence.lstrip("#*- ").strip()
            if len(cleaned) < 4:
                continue
            sent_tokens = {
                _stem_token(tok)
                for tok in _TOKEN_RE.findall(cleaned.lower())
                if tok not in _STOP_WORDS
            }
            overlap = len(query_tokens & sent_tokens)
            overlap_ratio = overlap / max(1, len(query_tokens))
            # Combine retrieval similarity with sentence-level query overlap
            score = (ctx.similarity * 0.55) + (overlap_ratio * 0.95) + (0.04 / (pos + 1))
            scored_Passages.append((score, source_num, ctx, cleaned))

    scored_Passages.sort(key=lambda item: item[0], reverse=True)

    selected: list[tuple[int, RagContextChunk, str]] = []
    seen_texts: set[str] = set()
    for _, source_num, ctx, text in scored_Passages:
        fingerprint = text.lower()
        if fingerprint in seen_texts:
            continue
        seen_texts.add(fingerprint)
        selected.append((source_num, ctx, text))
        if len(selected) >= 4:
            break

    if not selected:
        top = contexts[0]
        excerpt = top.content.strip()[:420]
        return (
            f"Based on **{top.documentTitle}** (`chunk #{top.chunkIndex}`):\n\n"
            f"> {excerpt}\n\n"
            f"_Grounded from [Source 1: {top.documentTitle}]._ "
        )

    lead_source_num, lead_ctx, lead_text = selected[0]
    lines = [
        f"Based on your workspace knowledge base, {lead_text} **[Source {lead_source_num}: {lead_ctx.documentTitle}, chunk #{lead_ctx.chunkIndex}]**."
    ]

    if len(selected) > 1:
        lines.append("\n**Supporting Grounded Context:**")
        for source_num, ctx, text in selected[1:]:
            lines.append(
                f"- {text} _([Source {source_num}: {ctx.documentTitle}, chunk #{ctx.chunkIndex}])_"
            )

    cited_titles = list(dict.fromkeys(f"[Source {idx}] {c.documentTitle}" for idx, c in enumerate(contexts, start=1)))
    lines.append(f"\n_Retrieved {len(contexts)} chunk(s): {', '.join(cited_titles[:4])}._")
    return "\n".join(lines)


async def generate_grounded_chat_answer(
    query: str,
    contexts: list[RagContextChunk],
    history: list[ChatTurn],
    settings: AiServiceSettings,
) -> tuple[str, str, str]:
    """Generate a grounded RAG response using OpenAI, Gemini, or the deterministic local synthesizer."""
    provider = settings.active_provider
    system_prompt = _build_rag_system_prompt(contexts)

    if provider == "openai":
        messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
        for turn in history[-8:]:
            role = "assistant" if turn.role == "ASSISTANT" else "user"
            messages.append({"role": role, "content": turn.content})
        messages.append({"role": "user", "content": query})

        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                f"{settings.openai_base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.openai_chat_model,
                    "messages": messages,
                    "temperature": 0.2,
                },
            )
            resp.raise_for_status()
            payload = resp.json()
            answer = payload["choices"][0]["message"]["content"].strip()
            return answer, settings.openai_chat_model, "openai"

    if provider == "gemini":
        contents: list[dict[str, object]] = []
        for turn in history[-8:]:
            role = "model" if turn.role == "ASSISTANT" else "user"
            contents.append({"role": role, "parts": [{"text": turn.content}]})
        contents.append({"role": "user", "parts": [{"text": query}]})

        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_chat_model}:generateContent",
                params={"key": settings.gemini_api_key},
                json={
                    "systemInstruction": {"parts": [{"text": system_prompt}]},
                    "contents": contents,
                    "generationConfig": {"temperature": 0.2},
                },
            )
            resp.raise_for_status()
            payload = resp.json()
            candidates = payload.get("candidates", [])
            parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
            answer = "".join(part.get("text", "") for part in parts).strip()
            return answer or _generate_local_grounded_answer(query, contexts), settings.gemini_chat_model, "gemini"

    answer = _generate_local_grounded_answer(query, contexts)
    return answer, "local-grounded-rag-v1", "local"
