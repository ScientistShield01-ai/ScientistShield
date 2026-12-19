export interface TextChunk {
  chunkIndex: number;
  content: string;
  charLength: number;
  estimatedTokens: number;
}

export interface ChunkingOptions {
  maxChars?: number;
  overlapChars?: number;
}

function splitLongSegment(segment: string, maxChars: number, overlapChars: number): string[] {
  const pieces: string[] = [];
  let cursor = 0;

  while (cursor < segment.length) {
    let end = Math.min(cursor + maxChars, segment.length);
    if (end < segment.length) {
      // Prefer breaking on sentence or whitespace boundary near maxChars
      const window = segment.slice(cursor, end);
      const sentenceBreak = Math.max(
        window.lastIndexOf(". "),
        window.lastIndexOf(".\n"),
        window.lastIndexOf("! "),
        window.lastIndexOf("? "),
        window.lastIndexOf("\n"),
      );
      if (sentenceBreak >= Math.floor(maxChars * 0.5)) {
        end = cursor + sentenceBreak + 1;
      } else {
        const wordBreak = window.lastIndexOf(" ");
        if (wordBreak >= Math.floor(maxChars * 0.5)) {
          end = cursor + wordBreak;
        }
      }
    }

    const slice = segment.slice(cursor, end).trim();
    if (slice.length > 0) {
      pieces.push(slice);
    }

    if (end >= segment.length) {
      break;
    }

    cursor = Math.max(cursor + 1, end - overlapChars);
  }

  return pieces;
}

/**
 * Splits plain text or Markdown into coherent, context-overlapping semantic chunks.
 */
export function chunkDocumentText(
  rawText: string,
  options: ChunkingOptions = {},
): TextChunk[] {
  const maxChars = options.maxChars ?? 900;
  const overlapChars = Math.min(options.overlapChars ?? 140, Math.floor(maxChars / 3));

  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return [];
  }

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter((para) => para.length > 0);

  const rawChunks: string[] = [];
  let buffer = "";

  for (const paragraph of paragraphs) {
    if (paragraph.length > maxChars) {
      if (buffer.length > 0) {
        rawChunks.push(buffer);
        buffer = "";
      }
      rawChunks.push(...splitLongSegment(paragraph, maxChars, overlapChars));
      continue;
    }

    const candidate = buffer.length > 0 ? `${buffer}\n\n${paragraph}` : paragraph;
    if (candidate.length <= maxChars) {
      buffer = candidate;
    } else {
      if (buffer.length > 0) {
        rawChunks.push(buffer);
      }
      const tailOverlap =
        overlapChars > 0 && buffer.length > overlapChars
          ? buffer.slice(buffer.length - overlapChars).trim()
          : "";
      const overlappedCandidate =
        tailOverlap.length > 0 ? `${tailOverlap}\n\n${paragraph}` : paragraph;
      buffer = overlappedCandidate.length <= maxChars ? overlappedCandidate : paragraph;
    }
  }

  if (buffer.length > 0) {
    rawChunks.push(buffer);
  }

  return rawChunks.map((content, chunkIndex) => ({
    chunkIndex,
    content,
    charLength: content.length,
    estimatedTokens: Math.max(1, Math.ceil(content.length / 4)),
  }));
}
