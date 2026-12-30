"use client";

import type { FitnessLanguage, FitnessReaderSection } from "@repo/contracts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme-provider";

type ReaderThemeKey = "paper" | "sepia" | "night";
type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;

interface WordToken {
  wordIndexInSentence: number;
  globalWordIndex: number;
  text: string;
  charStart: number;
  charEnd: number;
  weight: number;
}

interface SpokenSentence {
  sentenceIndex: number;
  sectionIndex: number;
  kind: "heading" | "paragraph" | "cue";
  paragraphGroup: number;
  rawText: string;
  words: WordToken[];
}

interface KindleSpeechifyReaderProps {
  sectionsEn: FitnessReaderSection[];
  sectionsHi: FitnessReaderSection[];
  language: FitnessLanguage;
  onLanguageChange: (next: FitnessLanguage) => void;
  audioUrlEn?: string | null;
  audioUrlHi?: string | null;
  lessonTitleEn: string;
  lessonTitleHi: string;
  compactPreview?: boolean;
}

const SPEED_OPTIONS: readonly PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

const FONT_SIZE_CLASSES = [
  "text-[15px] leading-[1.85]",
  "text-[17px] leading-[1.92]",
  "text-[19px] leading-[1.98]",
  "text-[21px] leading-[2.05]",
] as const;

const THEME_CONFIG: Record<
  ReaderThemeKey,
  {
    labelEn: string;
    labelHi: string;
    shellClass: string;
    toolbarClass: string;
    headingClass: string;
    bodyClass: string;
    mutedClass: string;
    activeSentenceClass: string;
    activeWordClass: string;
    cueBoxClass: string;
    sectionChipIdle: string;
    sectionChipActive: string;
  }
> = {
  paper: {
    labelEn: "Calm Paper",
    labelHi: "शांत पेपर",
    shellClass: "border-slate-200/90 bg-[#F8FAFC] text-slate-900",
    toolbarClass: "border-slate-200 bg-slate-100/90 text-slate-800",
    headingClass: "text-slate-950",
    bodyClass: "text-slate-800",
    mutedClass: "text-slate-500",
    activeSentenceClass: "rounded-lg bg-sky-200/55 ring-1 ring-sky-400/50",
    activeWordClass: "rounded bg-sky-400 px-1 py-0.5 font-semibold text-slate-950 shadow-sm",
    cueBoxClass: "border-slate-200 bg-white text-slate-800",
    sectionChipIdle: "border-slate-300 bg-white text-slate-600 hover:bg-slate-200/60",
    sectionChipActive: "border-slate-800 bg-slate-900 text-white",
  },
  sepia: {
    labelEn: "Kindle Sepia",
    labelHi: "किंडल सेपिया",
    shellClass: "border-amber-900/25 bg-[#FAF1DF] text-[#2A201B]",
    toolbarClass: "border-amber-900/15 bg-[#F2E5CB] text-[#3A2B23]",
    headingClass: "text-[#1E1511]",
    bodyClass: "text-[#2E231D]",
    mutedClass: "text-[#6D5A4B]",
    activeSentenceClass: "rounded-lg bg-amber-300/35 ring-1 ring-amber-500/40",
    activeWordClass: "rounded bg-amber-400 px-1 py-0.5 font-semibold text-stone-950 shadow-sm",
    cueBoxClass: "border-amber-800/20 bg-[#F3E6CE] text-[#33261E]",
    sectionChipIdle: "border-amber-900/20 bg-[#FAF1DF] text-[#5C493B] hover:bg-amber-200/50",
    sectionChipActive: "border-amber-700/50 bg-amber-700 text-amber-50",
  },
  night: {
    labelEn: "Night Slate",
    labelHi: "नाइट स्लेट",
    shellClass: "border-stone-800 bg-[#10151F] text-stone-100",
    toolbarClass: "border-stone-800 bg-[#161D2B] text-stone-200",
    headingClass: "text-amber-100",
    bodyClass: "text-stone-200",
    mutedClass: "text-stone-400",
    activeSentenceClass: "rounded-lg bg-teal-500/15 ring-1 ring-teal-400/35",
    activeWordClass: "rounded bg-amber-400 px-1 py-0.5 font-semibold text-stone-950 shadow-sm",
    cueBoxClass: "border-stone-800 bg-[#151C28] text-stone-200",
    sectionChipIdle: "border-stone-700 bg-stone-900 text-stone-300 hover:border-stone-600",
    sectionChipActive: "border-amber-400/60 bg-amber-400/20 text-amber-200",
  },
};

function splitIntoSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return [];
  }
  // Split cleanly on English (. ! ?) or Hindi Devanagari Purna Viram (।) followed by space
  const parts = cleaned.split(/(?<=[.!?।])\s+/u).filter((part) => part.trim().length > 0);
  return parts.length > 0 ? parts : [cleaned];
}

function tokenizeSections(sections: readonly FitnessReaderSection[]): SpokenSentence[] {
  const sentences: SpokenSentence[] = [];
  let globalWordCounter = 0;
  let paragraphCounter = 0;

  const buildSentence = (
    raw: string,
    sectionIndex: number,
    kind: "heading" | "paragraph" | "cue",
    paragraphGroup: number,
  ): SpokenSentence | null => {
    const trimmed = raw.trim();
    if (!trimmed) {
      return null;
    }

    const words: WordToken[] = [];
    const regex = /\S+/gu;
    let match: RegExpExecArray | null = regex.exec(trimmed);
    while (match !== null) {
      const wordText = match[0];
      const charStart = match.index;
      const charEnd = charStart + wordText.length;
      const hasPausePunct = /[,.;:!?।—-]$/u.test(wordText);
      const weight = Math.max(2, wordText.length) + (hasPausePunct ? 3.5 : 0);

      words.push({
        wordIndexInSentence: words.length,
        globalWordIndex: globalWordCounter++,
        text: wordText,
        charStart,
        charEnd,
        weight,
      });
      match = regex.exec(trimmed);
    }

    if (words.length === 0) {
      return null;
    }

    return {
      sentenceIndex: sentences.length,
      sectionIndex,
      kind,
      paragraphGroup,
      rawText: trimmed,
      words,
    };
  };

  sections.forEach((section, sectionIdx) => {
    const headingGroup = paragraphCounter++;
    const headingSentence = buildSentence(section.heading, sectionIdx, "heading", headingGroup);
    if (headingSentence) {
      sentences.push(headingSentence);
    }

    const rawParagraphs = section.body
      .split(/\n+/u)
      .map((p) => p.trim())
      .filter(Boolean);

    for (const para of rawParagraphs) {
      const pGroup = paragraphCounter++;
      const split = splitIntoSentences(para);
      for (const sentenceStr of split) {
        const built = buildSentence(sentenceStr, sectionIdx, "paragraph", pGroup);
        if (built) {
          sentences.push(built);
        }
      }
    }

    if (section.cues && section.cues.length > 0) {
      for (const cue of section.cues) {
        const cGroup = paragraphCounter++;
        const built = buildSentence(cue, sectionIdx, "cue", cGroup);
        if (built) {
          sentences.push(built);
        }
      }
    }
  });

  return sentences;
}

export function KindleSpeechifyReader({
  sectionsEn,
  sectionsHi,
  language,
  onLanguageChange,
  audioUrlEn,
  audioUrlHi,
  lessonTitleEn,
  lessonTitleHi,
  compactPreview = false,
}: KindleSpeechifyReaderProps) {
  const { resolvedTheme } = useTheme();
  // Harmoniously default reader theme with global `resolvedTheme` (`Calm Paper` for Light, `Night Slate` for Dark)
  // while preserving manual 3-mode override (`Calm Paper` / `Kindle Sepia` / `Night Slate`).
  const [manualThemeOverride, setManualThemeOverride] = useState<ReaderThemeKey | null>(null);
  const theme: ReaderThemeKey =
    manualThemeOverride ?? (resolvedTheme === "dark" ? "night" : "paper");

  const [fontStep, setFontStep] = useState<number>(1);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(-1);
  const [activeWordIdxInSentence, setActiveWordIdxInSentence] = useState<number>(-1);
  const [voiceStatusLabel, setVoiceStatusLabel] = useState<string>("");
  const [useCustomAudioStream, setUseCustomAudioStream] = useState<boolean>(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const playbackRunIdRef = useRef<number>(0);
  const fallbackIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pacedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sentenceDomRefs = useRef<Map<number, HTMLElement>>(new Map());
  const customAudioRef = useRef<HTMLAudioElement | null>(null);
  const speedRef = useRef<PlaybackSpeed>(speed);
  speedRef.current = speed;

  const activeSections = language === "hi" ? sectionsHi : sectionsEn;
  const activeCustomAudioUrl = language === "hi" ? audioUrlHi : audioUrlEn;
  const sentences = useMemo(() => tokenizeSections(activeSections), [activeSections]);

  const totalWords = useMemo(
    () => sentences.reduce((acc, s) => acc + s.words.length, 0),
    [sentences],
  );

  const sectionStartSentenceMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const s of sentences) {
      if (!map.has(s.sectionIndex)) {
        map.set(s.sectionIndex, s.sentenceIndex);
      }
    }
    return map;
  }, [sentences]);

  // Discover browser SpeechSynthesis voices (`hi-IN` & `en-IN` / `en-US`)
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (fallbackIntervalRef.current) {
      clearInterval(fallbackIntervalRef.current);
      fallbackIntervalRef.current = null;
    }
    if (pacedTimeoutRef.current) {
      clearTimeout(pacedTimeoutRef.current);
      pacedTimeoutRef.current = null;
    }
  }, []);

  const stopNarration = useCallback(
    (resetPosition = true) => {
      playbackRunIdRef.current += 1;
      clearTimers();

      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speechSynthesis cancel errors
        }
      }

      if (customAudioRef.current) {
        customAudioRef.current.pause();
        if (resetPosition) {
          customAudioRef.current.currentTime = 0;
        }
      }

      setIsPlaying(false);
      setIsPaused(false);
      if (resetPosition) {
        setActiveSentenceIdx(-1);
        setActiveWordIdxInSentence(-1);
      }
    },
    [clearTimers],
  );

  // Clean up speech synthesis on unmount or lesson change
  useEffect(() => {
    stopNarration(true);
    setUseCustomAudioStream(Boolean(activeCustomAudioUrl));
  }, [lessonTitleEn, lessonTitleHi, activeCustomAudioUrl, stopNarration]);

  // Smooth auto-scroll active sentence into view inside reader
  useEffect(() => {
    if (!autoScroll || activeSentenceIdx < 0 || !isPlaying) {
      return;
    }
    const node = sentenceDomRefs.current.get(activeSentenceIdx);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeSentenceIdx, autoScroll, isPlaying]);

  const selectBestVoice = useCallback(
    (targetLang: FitnessLanguage): SpeechSynthesisVoice | null => {
      if (availableVoices.length === 0) {
        return null;
      }
      if (targetLang === "hi") {
        return (
          availableVoices.find((v) => v.lang.toLowerCase() === "hi-in") ??
          availableVoices.find((v) => v.lang.toLowerCase().startsWith("hi")) ??
          null
        );
      }
      return (
        availableVoices.find((v) => v.lang.toLowerCase() === "en-in") ??
        availableVoices.find((v) => v.lang.toLowerCase() === "en-us") ??
        availableVoices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
        null
      );
    },
    [availableVoices],
  );

  const speakSentenceAt = useCallback(
    (targetSentenceIdx: number, runId: number) => {
      if (runId !== playbackRunIdRef.current) {
        return;
      }

      if (targetSentenceIdx < 0 || targetSentenceIdx >= sentences.length) {
        clearTimers();
        setIsPlaying(false);
        setIsPaused(false);
        setActiveSentenceIdx(-1);
        setActiveWordIdxInSentence(-1);
        return;
      }

      const sentence = sentences[targetSentenceIdx]!;
      clearTimers();
      setActiveSentenceIdx(targetSentenceIdx);
      setActiveWordIdxInSentence(0);
      setIsPlaying(true);
      setIsPaused(false);

      const currentRate = speedRef.current;
      const totalSentenceWeight = sentence.words.reduce((sum, w) => sum + w.weight, 0);
      // Calibrated reading cadence (~148 WPM at 1.0x -> ~72ms per character weight unit)
      const estimatedDurationMs = Math.max(
        950,
        Math.round((totalSentenceWeight * 68) / currentRate),
      );

      // Build cumulative weight thresholds for smooth proportional fallback word highlighting
      const cumulativeWeights: number[] = [];
      let running = 0;
      for (const word of sentence.words) {
        running += word.weight;
        cumulativeWeights.push(running / totalSentenceWeight);
      }

      let boundaryDetected = false;
      const startedAt = Date.now();

      const startWordTicker = () => {
        if (fallbackIntervalRef.current) {
          clearInterval(fallbackIntervalRef.current);
        }
        fallbackIntervalRef.current = setInterval(() => {
          if (runId !== playbackRunIdRef.current || boundaryDetected) {
            return;
          }
          const elapsed = Date.now() - startedAt;
          const ratio = Math.min(0.995, elapsed / estimatedDurationMs);
          const idx = cumulativeWeights.findIndex((threshold) => ratio <= threshold);
          if (idx !== -1) {
            setActiveWordIdxInSentence(idx);
          } else {
            setActiveWordIdxInSentence(sentence.words.length - 1);
          }
        }, 55);
      };

      const startGuidedPacedFallback = (reasonLabel: string) => {
        setVoiceStatusLabel(reasonLabel);
        startWordTicker();
        pacedTimeoutRef.current = setTimeout(() => {
          if (runId !== playbackRunIdRef.current) {
            return;
          }
          speakSentenceAt(targetSentenceIdx + 1, runId);
        }, estimatedDurationMs + 140);
      };

      const canUseWebSpeech =
        typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof SpeechSynthesisUtterance !== "undefined";

      if (!canUseWebSpeech) {
        startGuidedPacedFallback(
          language === "hi" ? "लाइव शब्द पठन मोड" : "Guided Live Word Sync",
        );
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(sentence.rawText);
        const chosenVoice = selectBestVoice(language);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
          utterance.lang = chosenVoice.lang;
          setVoiceStatusLabel(`${chosenVoice.name} (${chosenVoice.lang})`);
        } else {
          utterance.lang = language === "hi" ? "hi-IN" : "en-US";
          setVoiceStatusLabel(language === "hi" ? "हिन्दी वाचन (hi-IN)" : "English Voice (en-US)");
        }
        utterance.rate = currentRate;
        utterance.pitch = 1;

        let utteranceStarted = false;

        // Watchdog: if headless browser / OS without speech-dispatcher never fires `onstart`,
        // seamlessly engage Guided Live Word Sync so word-by-word highlighting still runs!
        const watchdog = setTimeout(() => {
          if (!utteranceStarted && runId === playbackRunIdRef.current) {
            try {
              window.speechSynthesis.cancel();
            } catch {
              // Ignore
            }
            startGuidedPacedFallback(
              language === "hi"
                ? "सिंक्रोनाइज़्ड लाइव रीडर (hi-IN)"
                : "Synchronized Live Word Reader",
            );
          }
        }, 550);

        utterance.onstart = () => {
          if (runId !== playbackRunIdRef.current) {
            clearTimeout(watchdog);
            return;
          }
          utteranceStarted = true;
          clearTimeout(watchdog);
          startWordTicker();
        };

        utterance.onboundary = (event: SpeechSynthesisEvent) => {
          if (runId !== playbackRunIdRef.current) {
            return;
          }
          if (typeof event.charIndex === "number") {
            const charIdx = event.charIndex;
            const matchedIdx = sentence.words.findIndex(
              (w) => charIdx >= w.charStart && charIdx <= w.charEnd + 1,
            );
            if (matchedIdx !== -1) {
              boundaryDetected = true;
              setActiveWordIdxInSentence(matchedIdx);
            }
          }
        };

        utterance.onend = () => {
          clearTimeout(watchdog);
          if (runId !== playbackRunIdRef.current) {
            return;
          }
          clearTimers();
          speakSentenceAt(targetSentenceIdx + 1, runId);
        };

        utterance.onerror = () => {
          clearTimeout(watchdog);
          if (runId !== playbackRunIdRef.current) {
            return;
          }
          if (!utteranceStarted) {
            startGuidedPacedFallback(
              language === "hi"
                ? "सिंक्रोनाइज़्ड लाइव रीडर (hi-IN)"
                : "Synchronized Live Word Reader",
            );
          }
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        startGuidedPacedFallback(
          language === "hi" ? "लाइव शब्द पठन मोड" : "Guided Live Word Sync",
        );
      }
    },
    [clearTimers, language, selectBestVoice, sentences],
  );

  const startFromSentence = useCallback(
    (sentenceIndex: number) => {
      if (sentences.length === 0) {
        return;
      }

      if (useCustomAudioStream && activeCustomAudioUrl && customAudioRef.current) {
        const audio = customAudioRef.current;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = (sentenceIndex / sentences.length) * audio.duration;
        }
        audio.playbackRate = speedRef.current;
        void audio.play();
        setIsPlaying(true);
        setIsPaused(false);
        setActiveSentenceIdx(sentenceIndex);
        setActiveWordIdxInSentence(0);
        return;
      }

      playbackRunIdRef.current += 1;
      const runId = playbackRunIdRef.current;
      speakSentenceAt(sentenceIndex, runId);
    },
    [activeCustomAudioUrl, sentences.length, speakSentenceAt, useCustomAudioStream],
  );

  const handlePlayPauseToggle = () => {
    if (sentences.length === 0) {
      return;
    }

    if (useCustomAudioStream && activeCustomAudioUrl && customAudioRef.current) {
      const audio = customAudioRef.current;
      if (isPlaying && !isPaused) {
        audio.pause();
        setIsPaused(true);
        setIsPlaying(false);
      } else {
        audio.playbackRate = speed;
        void audio.play();
        setIsPlaying(true);
        setIsPaused(false);
      }
      return;
    }

    if (isPlaying && !isPaused) {
      // Pause cleanly and remember activeSentenceIdx
      playbackRunIdRef.current += 1;
      clearTimers();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      setIsPaused(true);
      return;
    }

    const resumeIdx = activeSentenceIdx >= 0 ? activeSentenceIdx : 0;
    startFromSentence(resumeIdx);
  };

  const handleSpeedChange = (nextSpeed: PlaybackSpeed) => {
    setSpeed(nextSpeed);
    speedRef.current = nextSpeed;
    if (customAudioRef.current) {
      customAudioRef.current.playbackRate = nextSpeed;
    }
    if (isPlaying && !useCustomAudioStream) {
      const currentIdx = activeSentenceIdx >= 0 ? activeSentenceIdx : 0;
      playbackRunIdRef.current += 1;
      const runId = playbackRunIdRef.current;
      speakSentenceAt(currentIdx, runId);
    }
  };

  const handleLanguageSwitch = (nextLang: FitnessLanguage) => {
    if (nextLang === language) {
      return;
    }
    stopNarration(true);
    onLanguageChange(nextLang);
  };

  // Sync HTML5 `<audio>` stream progress onto active sentence & word tokens when admin audio URL is active
  const handleCustomAudioTimeUpdate = () => {
    const audio = customAudioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0 || totalWords === 0) {
      return;
    }
    const progressRatio = Math.min(0.999, Math.max(0, audio.currentTime / audio.duration));
    const targetGlobalWord = Math.floor(progressRatio * totalWords);
    const matchedSentence = sentences.find((s) => {
      const first = s.words[0]?.globalWordIndex ?? 0;
      const last = s.words[s.words.length - 1]?.globalWordIndex ?? 0;
      return targetGlobalWord >= first && targetGlobalWord <= last;
    });
    if (matchedSentence) {
      setActiveSentenceIdx(matchedSentence.sentenceIndex);
      const wordOffset =
        targetGlobalWord - (matchedSentence.words[0]?.globalWordIndex ?? 0);
      setActiveWordIdxInSentence(Math.max(0, wordOffset));
    }
  };

  const currentTheme = THEME_CONFIG[theme];
  const activeSectionIdx =
    activeSentenceIdx >= 0 ? (sentences[activeSentenceIdx]?.sectionIndex ?? 0) : 0;

  // Group sentences per section for Kindle book layout
  const sectionsRenderModel = useMemo(() => {
    return activeSections.map((section, sectionIdx) => {
      const sectionSentences = sentences.filter((s) => s.sectionIndex === sectionIdx);
      const headingSentence = sectionSentences.find((s) => s.kind === "heading") ?? null;

      const paragraphMap = new Map<number, SpokenSentence[]>();
      const cueSentences: SpokenSentence[] = [];

      for (const s of sectionSentences) {
        if (s.kind === "paragraph") {
          const list = paragraphMap.get(s.paragraphGroup) ?? [];
          list.push(s);
          paragraphMap.set(s.paragraphGroup, list);
        } else if (s.kind === "cue") {
          cueSentences.push(s);
        }
      }

      return {
        section,
        sectionIdx,
        headingSentence,
        paragraphs: Array.from(paragraphMap.values()),
        cueSentences,
      };
    });
  }, [activeSections, sentences]);

  const renderInteractiveSentence = (sentence: SpokenSentence, extraClass = "") => {
    const isActiveSentence = sentence.sentenceIndex === activeSentenceIdx;

    return (
      <span
        key={sentence.sentenceIndex}
        ref={(el) => {
          if (el) {
            sentenceDomRefs.current.set(sentence.sentenceIndex, el);
          } else {
            sentenceDomRefs.current.delete(sentence.sentenceIndex);
          }
        }}
        role="button"
        tabIndex={0}
        title={
          language === "hi"
            ? "यहाँ से सुनने के लिए क्लिक करें"
            : "Click to listen from this sentence"
        }
        onClick={() => startFromSentence(sentence.sentenceIndex)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            startFromSentence(sentence.sentenceIndex);
          }
        }}
        data-sentence-index={sentence.sentenceIndex}
        data-sentence-active={isActiveSentence ? "true" : "false"}
        className={`cursor-pointer transition-colors duration-150 ${
          isActiveSentence ? `${currentTheme.activeSentenceClass} px-1 py-0.5` : "hover:opacity-85"
        } ${extraClass}`}
      >
        {sentence.words.map((word, idx) => {
          const isActiveWord =
            isActiveSentence && word.wordIndexInSentence === activeWordIdxInSentence;
          return (
            <span key={word.globalWordIndex}>
              <span
                data-word-active={isActiveWord ? "true" : "false"}
                className={`transition-all duration-100 ${
                  isActiveWord ? currentTheme.activeWordClass : ""
                }`}
              >
                {word.text}
              </span>
              {idx < sentence.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </span>
    );
  };

  return (
    <section
      aria-label="Kindle & Speechify Bilingual Reader"
      data-testid="kindle-speechify-reader"
      data-reader-theme={theme}
      className={`overflow-hidden rounded-3xl border shadow-xl transition-colors duration-200 dark:shadow-2xl ${currentTheme.shellClass}`}
    >
      {/* Top Reader Controls: Bilingual Toggle, Theme Modes, Typography */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${currentTheme.toolbarClass}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-widest opacity-75">
            {language === "hi" ? "किंडल + स्पीचिफ़ाई रीडर" : "Kindle + Speechify Studio"}
          </span>

          {/* Instant Bilingual Toggle (HI / EN) */}
          <div
            role="group"
            aria-label="Reader Language Toggle"
            className="inline-flex rounded-full border border-stone-500/30 bg-black/10 p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              data-testid="reader-lang-hi"
              onClick={() => handleLanguageSwitch("hi")}
              className={`rounded-full px-3 py-1 transition ${
                language === "hi"
                  ? "bg-amber-500 text-stone-950 shadow"
                  : "opacity-75 hover:opacity-100"
              }`}
            >
              हिन्दी (HI)
            </button>
            <button
              type="button"
              data-testid="reader-lang-en"
              onClick={() => handleLanguageSwitch("en")}
              className={`rounded-full px-3 py-1 transition ${
                language === "en"
                  ? "bg-amber-500 text-stone-950 shadow"
                  : "opacity-75 hover:opacity-100"
              }`}
            >
              English (EN)
            </button>
          </div>
        </div>

        {/* Theme Switcher & A-/A+ Font Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Reader Theme Selector"
            className="inline-flex items-center gap-1 rounded-full border border-stone-500/25 bg-black/5 p-1 text-[11px] font-semibold"
          >
            {(["paper", "sepia", "night"] as const).map((themeKey) => (
              <button
                key={themeKey}
                type="button"
                aria-pressed={theme === themeKey}
                data-testid={`reader-theme-${themeKey}`}
                onClick={() => setManualThemeOverride(themeKey)}
                className={`rounded-full px-2.5 py-0.5 transition ${
                  theme === themeKey
                    ? "bg-stone-900 text-amber-100 shadow-sm"
                    : "opacity-75 hover:opacity-100"
                }`}
              >
                {language === "hi"
                  ? THEME_CONFIG[themeKey].labelHi
                  : THEME_CONFIG[themeKey].labelEn}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Font Size Controls"
            className="inline-flex items-center rounded-full border border-stone-500/25 bg-black/5 p-0.5 text-xs font-bold"
          >
            <button
              type="button"
              aria-label="A− Decrease font size"
              disabled={fontStep === 0}
              onClick={() => setFontStep((s) => Math.max(0, s - 1))}
              className="rounded-full px-2.5 py-0.5 transition hover:bg-black/10 disabled:opacity-35"
            >
              A&minus;
            </button>
            <button
              type="button"
              aria-label="A+ Increase font size"
              disabled={fontStep === FONT_SIZE_CLASSES.length - 1}
              onClick={() =>
                setFontStep((s) => Math.min(FONT_SIZE_CLASSES.length - 1, s + 1))
              }
              className="rounded-full px-2.5 py-0.5 transition hover:bg-black/10 disabled:opacity-35"
            >
              A+
            </button>
          </div>
        </div>
      </div>

      {/* Speechify Audio Narration Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 ${currentTheme.toolbarClass}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="reader-play-pause"
            onClick={handlePlayPauseToggle}
            className="inline-flex items-center gap-2 rounded-full bg-amber-500 px-4 py-1.5 text-xs font-bold text-stone-950 shadow transition hover:bg-amber-400"
          >
            {isPlaying && !isPaused ? (
              <>
                <span aria-hidden="true">⏸</span>
                {language === "hi" ? "रोकें (Pause)" : "Pause Narration"}
              </>
            ) : isPaused ? (
              <>
                <span aria-hidden="true">▶</span>
                {language === "hi" ? "आगे सुनें" : "Resume Reading"}
              </>
            ) : (
              <>
                <span aria-hidden="true">▶</span>
                {language === "hi" ? "ऑडियो पठन सुनें" : "Listen with Highlight"}
              </>
            )}
          </button>

          {(isPlaying || isPaused || activeSentenceIdx >= 0) && (
            <button
              type="button"
              data-testid="reader-stop-reset"
              onClick={() => stopNarration(true)}
              className="inline-flex items-center gap-1 rounded-full border border-stone-500/35 px-3 py-1.5 text-xs font-semibold transition hover:bg-black/10"
            >
              <span aria-hidden="true">⏹</span>
              {language === "hi" ? "रीसेट" : "Reset"}
            </button>
          )}

          {/* Speed Selector */}
          <div className="inline-flex items-center gap-1 rounded-full border border-stone-500/25 bg-black/5 px-2 py-0.5 text-[11px] font-semibold">
            <span className="opacity-70">{language === "hi" ? "गति:" : "Speed:"}</span>
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleSpeedChange(opt)}
                className={`rounded-full px-2 py-0.5 transition ${
                  speed === opt
                    ? "bg-amber-500 font-bold text-stone-950"
                    : "opacity-75 hover:opacity-100"
                }`}
              >
                {opt}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          {activeCustomAudioUrl && (
            <button
              type="button"
              onClick={() => {
                stopNarration(true);
                setUseCustomAudioStream((prev) => !prev);
              }}
              className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-semibold"
            >
              {useCustomAudioStream
                ? language === "hi"
                  ? "स्टूडियो ऑडियो फ़ाइल सक्रिय"
                  : "Studio Audio Stream"
                : language === "hi"
                  ? "स्पीचिफ़ाई TTS सक्रिय"
                  : "Speechify TTS Voice"}
            </button>
          )}

          <label className="inline-flex cursor-pointer items-center gap-1.5 opacity-80">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="h-3 w-3 rounded accent-amber-500"
            />
            {language === "hi" ? "ऑटो-स्क्रॉल" : "Auto-scroll"}
          </label>

          {voiceStatusLabel && (
            <span className={`hidden font-mono md:inline ${currentTheme.mutedClass}`}>
              {voiceStatusLabel}
            </span>
          )}
        </div>
      </div>

      {/* Hidden HTML5 Audio stream when Admin provided audioUrlHi / audioUrlEn */}
      {activeCustomAudioUrl && (
        <audio
          ref={customAudioRef}
          src={activeCustomAudioUrl}
          preload="metadata"
          onTimeUpdate={handleCustomAudioTimeUpdate}
          onEnded={() => stopNarration(true)}
          className="hidden"
        />
      )}

      {/* Section Jump Bar */}
      <div
        className={`flex gap-2 overflow-x-auto border-b px-5 py-2.5 ${currentTheme.toolbarClass}`}
      >
        {activeSections.map((section, idx) => {
          const isCurrent = activeSectionIdx === idx && activeSentenceIdx >= 0;
          return (
            <button
              key={`${idx}-${section.heading}`}
              type="button"
              onClick={() => {
                const startIdx = sectionStartSentenceMap.get(idx) ?? 0;
                startFromSentence(startIdx);
              }}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                isCurrent
                  ? currentTheme.sectionChipActive
                  : currentTheme.sectionChipIdle
              }`}
            >
              §{idx + 1}.{" "}
              {section.heading.length > 34
                ? `${section.heading.slice(0, 34)}…`
                : section.heading}
            </button>
          );
        })}
      </div>

      {/* Editorial Kindle Book Canvas */}
      <div
        className={`${
          compactPreview ? "max-h-[460px]" : "max-h-[640px]"
        } overflow-y-auto px-6 py-7 sm:px-10 sm:py-9`}
      >
        <header className="mb-7 border-b border-current/10 pb-5">
          <p className={`text-xs font-semibold uppercase tracking-widest ${currentTheme.mutedClass}`}>
            {language === "hi"
              ? "इंटरैक्टिव द्विभाषी स्वाध्याय पृष्ठ • किसी भी वाक्य पर क्लिक करके सुनें"
              : "Interactive Studio Chapter • Click any sentence to start listening"}
          </p>
          <h2 className={`mt-1.5 font-serif text-2xl font-bold tracking-tight ${currentTheme.headingClass}`}>
            {language === "hi" ? lessonTitleHi : lessonTitleEn}
          </h2>
        </header>

        <div className={`space-y-8 font-serif ${FONT_SIZE_CLASSES[fontStep]}`}>
          {sectionsRenderModel.map(
            ({ section, sectionIdx, headingSentence, paragraphs, cueSentences }) => (
              <article key={`${sectionIdx}-${section.heading}`} className="space-y-4">
                <h3 className={`font-sans text-lg font-bold tracking-tight ${currentTheme.headingClass}`}>
                  {headingSentence
                    ? renderInteractiveSentence(headingSentence)
                    : section.heading}
                </h3>

                <div className={`space-y-4 ${currentTheme.bodyClass}`}>
                  {paragraphs.map((paraSentences, pIdx) => (
                    <p key={pIdx} className="tracking-[0.01em]">
                      {paraSentences.map((s, sIdx) => (
                        <span key={s.sentenceIndex}>
                          {renderInteractiveSentence(s)}
                          {sIdx < paraSentences.length - 1 ? " " : ""}
                        </span>
                      ))}
                    </p>
                  ))}
                </div>

                {cueSentences.length > 0 && (
                  <div className={`mt-3 rounded-2xl border p-4 font-sans text-sm ${currentTheme.cueBoxClass}`}>
                    <div className="mb-2 text-[11px] font-bold uppercase tracking-wider opacity-75">
                      {language === "hi"
                        ? "मुख्य संरेखण सूत्र (Alignment Cues)"
                        : "Studio Alignment Cues"}
                    </div>
                    <ul className="space-y-2">
                      {cueSentences.map((cueSentence) => (
                        <li key={cueSentence.sentenceIndex} className="flex items-start gap-2.5">
                          <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                          <span>{renderInteractiveSentence(cueSentence)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
