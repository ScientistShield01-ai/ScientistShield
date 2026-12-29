"use client";

import {
  CANONICAL_CHAKRA_CATALOG,
  CANONICAL_CHAKRA_KEYS,
  CANONICAL_MUSCLE_CATALOG,
  CANONICAL_MUSCLE_KEYS,
  CANONICAL_ORGAN_CATALOG,
  CANONICAL_ORGAN_KEYS,
  CANONICAL_PRACTICE_GROUPS,
  FITNESS_DIFFICULTIES,
  FITNESS_DISCIPLINES,
  FITNESS_SUPERVISION_LEVELS,
  YOGA_SUB_MODULES,
  YOGA_SUBMODULE_CATALOG,
  extractYoutubeVideoId,
  formatFitnessHierarchyBreadcrumb,
  type CanonicalChakraKey,
  type CanonicalMuscleKey,
  type CanonicalOrganKey,
  type FitnessDifficulty,
  type FitnessDiscipline,
  type FitnessLanguage,
  type FitnessLessonCard,
  type FitnessLessonDetail,
  type FitnessPathSummary,
  type FitnessSupervisionLevel,
  type YogaSubModule,
} from "@repo/contracts";
import { type FormEvent, useMemo, useState } from "react";
import {
  adminCreateFitnessLesson,
  adminCreateFitnessPath,
  adminDeleteFitnessLesson,
  adminDeleteFitnessPath,
  adminUpdateFitnessLesson,
  adminUpdateFitnessPath,
  fetchFitnessLessonDetail,
} from "@/lib/fitness-api";

interface EditableReaderSection {
  heading: string;
  body: string;
  cuesText: string;
}

interface AdminContentStudioProps {
  paths: FitnessPathSummary[];
  lessons: FitnessLessonCard[];
  language: FitnessLanguage;
  onCatalogMutated: (openedLesson?: FitnessLessonDetail) => Promise<void>;
}

const INPUT_CLASS =
  "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:placeholder-stone-500";

const LABEL_CLASS = "block text-xs font-medium text-stone-700 dark:text-stone-300";

export function AdminContentStudio({
  paths,
  lessons,
  onCatalogMutated,
}: AdminContentStudioProps) {
  const [activeEntityTab, setActiveEntityTab] = useState<"lessons" | "paths">("lessons");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  // ---------------- Path Form State ----------------
  const [editingPathId, setEditingPathId] = useState<string | null>(null);
  const [pathStageNumber, setPathStageNumber] = useState("1");
  const [pathPrerequisiteId, setPathPrerequisiteId] = useState("");
  const [pathDiscipline, setPathDiscipline] = useState<FitnessDiscipline>("YOGA");
  const [pathYogaSubModule, setPathYogaSubModule] = useState<YogaSubModule | null>("ASANA");
  const [pathStyle, setPathStyle] = useState("Classical Hatha");
  const [pathDifficulty, setPathDifficulty] = useState<FitnessDifficulty>("INTERMEDIATE");
  const [pathTitleEn, setPathTitleEn] = useState("");
  const [pathTitleHi, setPathTitleHi] = useState("");
  const [pathDescEn, setPathDescEn] = useState("");
  const [pathDescHi, setPathDescHi] = useState("");
  const [pathPedagogicalEn, setPathPedagogicalEn] = useState("");
  const [pathPedagogicalHi, setPathPedagogicalHi] = useState("");
  const [pathWeeks, setPathWeeks] = useState("6");
  const [pathCoverUrl, setPathCoverUrl] = useState("");
  const [pathPublished, setPathPublished] = useState(true);

  // ---------------- Lesson Form State ----------------
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonPathId, setLessonPathId] = useState<string>("");
  const [lessonPrereqId, setLessonPrereqId] = useState<string>("");
  const [lessonRequiresPrereqMastery, setLessonRequiresPrereqMastery] = useState(false);
  const [lessonStepOrder, setLessonStepOrder] = useState("1");
  const [lessonDiscipline, setLessonDiscipline] = useState<FitnessDiscipline>("YOGA");
  const [lessonYogaSubModule, setLessonYogaSubModule] = useState<YogaSubModule | null>("ASANA");
  const [lessonStyle, setLessonStyle] = useState("Classical Hatha");
  const [lessonCategory, setLessonCategory] = useState("Balance");
  const [lessonPracticeGroup, setLessonPracticeGroup] = useState<string>("Balancing Asanas");
  const [lessonDifficulty, setLessonDifficulty] = useState<FitnessDifficulty>("INTERMEDIATE");
  const [lessonSupervision, setLessonSupervision] =
    useState<FitnessSupervisionLevel>("SELF_PRACTICE");
  const [lessonDuration, setLessonDuration] = useState("18");
  const [lessonSanskrit, setLessonSanskrit] = useState("");
  const [lessonTitleEn, setLessonTitleEn] = useState("");
  const [lessonTitleHi, setLessonTitleHi] = useState("");
  const [lessonSubtitleEn, setLessonSubtitleEn] = useState("");
  const [lessonSubtitleHi, setLessonSubtitleHi] = useState("");
  const [lessonYoutubeInput, setLessonYoutubeInput] = useState(
    "https://www.youtube.com/watch?v=fBeTggchtlk",
  );
  const [lessonAnatomyImageUrl, setLessonAnatomyImageUrl] = useState("");
  const [lessonAudioUrlEn, setLessonAudioUrlEn] = useState("");
  const [lessonAudioUrlHi, setLessonAudioUrlHi] = useState("");
  const [lessonPrimaryMuscles, setLessonPrimaryMuscles] = useState<CanonicalMuscleKey[]>([
    "core",
    "shoulders",
  ]);
  const [lessonSecondaryMuscles, setLessonSecondaryMuscles] = useState<CanonicalMuscleKey[]>([
    "upper_back",
    "arms",
  ]);
  const [lessonOrgans, setLessonOrgans] = useState<CanonicalOrganKey[]>([
    "brain_nervous",
    "spine_chakra",
  ]);
  const [lessonChakras, setLessonChakras] = useState<CanonicalChakraKey[]>([
    "manipura",
    "ajna",
  ]);
  const [lessonContraEnText, setLessonContraEnText] = useState("");
  const [lessonContraHiText, setLessonContraHiText] = useState("");
  const [lessonCounterposeSlug, setLessonCounterposeSlug] = useState("");
  const [lessonComplementarySlugs, setLessonComplementarySlugs] = useState<string[]>([]);
  const [sectionsEn, setSectionsEn] = useState<EditableReaderSection[]>([
    {
      heading: "1. Posture & Technique",
      body: "Establish calm breath and structural integrity through the shoulder girdle before deepening the posture.",
      cuesText:
        "Root evenly through forearms and palms\nKeep neck completely free of compressive weight",
    },
  ]);
  const [sectionsHi, setSectionsHi] = useState<EditableReaderSection[]>([
    {
      heading: "1. आसन एवं अभ्यास विधि",
      body: "आसन में गहराई से उतरने से पूर्व श्वास की स्थिरता और कंधों के संतुलित संरेखण को स्थापित करें।",
      cuesText:
        "अग्रबाहु और हथेलियों से समान दबाव बनाएँ\nगर्दन को किसी भी अनावश्यक भार से पूर्णतः मुक्त रखें",
    },
  ]);
  const [lessonPublished, setLessonPublished] = useState(true);

  const previewYoutubeId = useMemo(
    () => extractYoutubeVideoId(lessonYoutubeInput),
    [lessonYoutubeInput],
  );

  const compatibleLessonPaths = useMemo(
    () =>
      paths.filter((p) => {
        if (p.discipline !== lessonDiscipline) return false;
        if (lessonDiscipline === "CALISTHENICS") return p.yogaSubModule === null;
        return p.yogaSubModule === (lessonYogaSubModule ?? "ASANA");
      }),
    [lessonDiscipline, lessonYogaSubModule, paths],
  );

  function handleLessonDisciplineChange(nextDiscipline: FitnessDiscipline) {
    setLessonDiscipline(nextDiscipline);
    if (nextDiscipline === "CALISTHENICS") {
      setLessonYogaSubModule(null);
      if (lessonPathId) {
        const selectedPath = paths.find((p) => p.id === lessonPathId);
        if (selectedPath && selectedPath.discipline !== "CALISTHENICS") {
          setLessonPathId("");
        }
      }
    } else {
      const nextSub: YogaSubModule = lessonYogaSubModule ?? "ASANA";
      setLessonYogaSubModule(nextSub);
      if (lessonPathId) {
        const selectedPath = paths.find((p) => p.id === lessonPathId);
        if (
          selectedPath &&
          (selectedPath.discipline !== "YOGA" || selectedPath.yogaSubModule !== nextSub)
        ) {
          setLessonPathId("");
        }
      }
    }
  }

  function handleLessonYogaSubModuleChange(nextSub: YogaSubModule) {
    setLessonYogaSubModule(nextSub);
    if (lessonPathId) {
      const selectedPath = paths.find((p) => p.id === lessonPathId);
      if (
        selectedPath &&
        (selectedPath.discipline !== "YOGA" || selectedPath.yogaSubModule !== nextSub)
      ) {
        setLessonPathId("");
      }
    }
  }

  function handlePathDisciplineChange(nextDiscipline: FitnessDiscipline) {
    setPathDiscipline(nextDiscipline);
    if (nextDiscipline === "CALISTHENICS") {
      setPathYogaSubModule(null);
    } else {
      setPathYogaSubModule((prev) => prev ?? "ASANA");
    }
  }

  function resetPathForm() {
    setEditingPathId(null);
    setPathStageNumber("1");
    setPathPrerequisiteId("");
    setPathDiscipline("YOGA");
    setPathYogaSubModule("ASANA");
    setPathStyle("Classical Hatha");
    setPathDifficulty("INTERMEDIATE");
    setPathTitleEn("");
    setPathTitleHi("");
    setPathDescEn("");
    setPathDescHi("");
    setPathPedagogicalEn("");
    setPathPedagogicalHi("");
    setPathWeeks("6");
    setPathCoverUrl("");
    setPathPublished(true);
  }

  function prefillSampleLesson() {
    setEditingLessonId(null);
    setLessonPathId("");
    setLessonDiscipline("YOGA");
    setLessonYogaSubModule("ASANA");
    setLessonStyle("Classical Hatha");
    setLessonCategory("Balance");
    setLessonPracticeGroup("Balancing Asanas");
    setLessonDifficulty("INTERMEDIATE");
    setLessonSupervision("CAUTION_REQUIRED");
    setLessonRequiresPrereqMastery(false);
    setLessonStepOrder("2");
    setLessonDuration("16");
    setLessonSanskrit("बकासन • Bakasana (Crane Arm Balance)");
    setLessonTitleEn("Bakasana — Mindful Crane Arm Balance");
    setLessonTitleHi("बकासन — बक बाहु-संतुलन एवं एकाग्र दृष्टि");
    setLessonSubtitleEn(
      "Connect serratus protraction, deep hip flexion, and steady forward drishti into an effortless arm balance.",
    );
    setLessonSubtitleHi(
      "हथेलियों की मज़बूत पकड़, सेरेटस उठाव और आगे की स्थिर दृष्टि से बकासन में सहज संतुलन साधें।",
    );
    setLessonYoutubeInput("https://www.youtube.com/watch?v=fBeTggchtlk");
    setLessonPrimaryMuscles(["shoulders", "core", "forearms_wrists", "arms"]);
    setLessonSecondaryMuscles(["chest", "hip_flexors", "upper_back"]);
    setLessonOrgans(["brain_nervous", "digestive", "spine_chakra"]);
    setLessonChakras(["manipura", "ajna"]);
    setLessonContraEnText(
      "Avoid during acute wrist sprain or carpal tunnel inflammation.\nDo not practice during pregnancy or uncontrolled hypertension.",
    );
    setLessonContraHiText(
      "कलाई में तीव्र मोच या कार्पल टनल दर्द में अभ्यास न करें।\nगर्भावस्था या अनियंत्रित उच्च रक्तचाप में वर्जित।",
    );
    setLessonCounterposeSlug("shavasana-matsya-kridasana-relaxation");
    setLessonComplementarySlugs(["scapular-pushups-and-hollow-body-hold"]);
    setSectionsEn([
      {
        heading: "1. Posture & Technique",
        body: "Bakasana is never forced by brute arm strength. When your knees nest high onto the triceps and your gaze stays calmly ahead—not downward—your pelvis floats over your wrists with lightness.",
        cuesText:
          "Grip the mat actively with all ten fingertips\nLook 45 cm ahead on the mat, never backward at your feet",
      },
      {
        heading: "2. Breathing Synchronization & Counterpose",
        body: "Inhale to dome the upper back; exhale to draw heels quietly toward the glutes. Step down smoothly and counter-stretch wrists gently before Shavasana.",
        cuesText: "Place a soft cushion ahead of your forehead while learning",
      },
    ]);
    setSectionsHi([
      {
        heading: "1. आसन एवं अभ्यास विधि",
        body: "बकासन केवल भुजाओं की ताकत से नहीं, बल्कि सटीक गुरुत्वाकर्षण केंद्र और शांत दृष्टि से सिद्ध होता है। जब दृष्टि नीचे के बजाय मैट पर थोड़ा आगे स्थिर रहती है, तो शरीर स्वतः हल्का होकर ऊपर उठता है।",
        cuesText:
          "दसों उंगलियों के पोरों से मैट पर सक्रिय पकड़ बनाएँ\nदृष्टि हाथों से लगभग डेढ़ फुट आगे स्थिर रखें",
      },
      {
        heading: "2. श्वसन समन्वय एवं प्रति-आसन",
        body: "पूरक करते हुए ऊपरी पीठ में उभार लाएँ और रेचक के साथ एड़ियों को नितंबों के समीप समेटें। अभ्यास के बाद कलाइयों को कोमल विश्राम दें।",
        cuesText: "प्रारंभिक अभ्यास में सिर के आगे मुलायम कुशन रखें",
      },
    ]);
    setFeedback(null);
  }

  async function loadLessonIntoEditor(card: FitnessLessonCard, cloneAsNew: boolean) {
    setBusy(true);
    setFeedback(null);
    try {
      const detail = await fetchFitnessLessonDetail(card.id);
      setActiveEntityTab("lessons");
      setEditingLessonId(cloneAsNew ? null : detail.id);
      setLessonPathId(detail.pathId ?? "");
      setLessonPrereqId(detail.primaryPrerequisiteId ?? "");
      setLessonRequiresPrereqMastery(detail.requiresMasteryOfPrerequisite);
      setLessonStepOrder(String(detail.stepOrder));
      setLessonDiscipline(detail.discipline);
      setLessonYogaSubModule(
        detail.discipline === "YOGA" ? (detail.yogaSubModule ?? "ASANA") : null,
      );
      setLessonStyle(detail.style);
      setLessonCategory(detail.category);
      setLessonPracticeGroup(detail.practiceGroup);
      setLessonDifficulty(detail.difficulty);
      setLessonSupervision(detail.supervisionLevel);
      setLessonDuration(String(detail.durationMinutes));
      setLessonSanskrit(detail.sanskritOrAltName ?? "");
      setLessonTitleEn(cloneAsNew ? `${detail.titleEn} (Workspace Edition)` : detail.titleEn);
      setLessonTitleHi(cloneAsNew ? `${detail.titleHi} (स्टूडियो संस्करण)` : detail.titleHi);
      setLessonSubtitleEn(detail.subtitleEn);
      setLessonSubtitleHi(detail.subtitleHi);
      setLessonYoutubeInput(detail.youtubeVideoId);
      setLessonAnatomyImageUrl(detail.anatomyImageUrl ?? "");
      setLessonAudioUrlEn(detail.audioUrlEn ?? "");
      setLessonAudioUrlHi(detail.audioUrlHi ?? "");
      setLessonPrimaryMuscles(detail.targetMusclesPrimary);
      setLessonSecondaryMuscles(detail.targetMusclesSecondary);
      setLessonOrgans(detail.targetOrgans);
      setLessonChakras(detail.targetChakras);
      setLessonContraEnText(detail.contraindicationsEn.join("\n"));
      setLessonContraHiText(detail.contraindicationsHi.join("\n"));
      setLessonCounterposeSlug(detail.counterposeSlug ?? "");
      setLessonComplementarySlugs(detail.complementarySlugs);
      setSectionsEn(
        detail.readerSectionsEn.map((s) => ({
          heading: s.heading,
          body: s.body,
          cuesText: (s.cues ?? []).join("\n"),
        })),
      );
      setSectionsHi(
        detail.readerSectionsHi.map((s) => ({
          heading: s.heading,
          body: s.body,
          cuesText: (s.cues ?? []).join("\n"),
        })),
      );
      setLessonPublished(detail.isPublished);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to load lesson into editor.",
      });
    } finally {
      setBusy(false);
    }
  }

  function toggleMuscle(key: CanonicalMuscleKey, target: "primary" | "secondary") {
    if (target === "primary") {
      setLessonPrimaryMuscles((prev) =>
        prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
      );
      setLessonSecondaryMuscles((prev) => prev.filter((item) => item !== key));
    } else {
      setLessonSecondaryMuscles((prev) =>
        prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
      );
      setLessonPrimaryMuscles((prev) => prev.filter((item) => item !== key));
    }
  }

  function toggleOrgan(key: CanonicalOrganKey) {
    setLessonOrgans((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }

  function toggleChakra(key: CanonicalChakraKey) {
    setLessonChakras((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }

  function toggleComplementarySlug(slug: string) {
    setLessonComplementarySlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  }

  async function handleSavePath(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const payload = {
        stageNumber: Number(pathStageNumber) || 1,
        prerequisitePathId: pathPrerequisiteId || null,
        discipline: pathDiscipline,
        yogaSubModule:
          pathDiscipline === "YOGA" ? (pathYogaSubModule ?? "ASANA") : null,
        style: pathStyle,
        difficulty: pathDifficulty,
        titleEn: pathTitleEn,
        titleHi: pathTitleHi,
        descriptionEn: pathDescEn,
        descriptionHi: pathDescHi,
        pedagogicalFocusEn: pathPedagogicalEn.trim() || null,
        pedagogicalFocusHi: pathPedagogicalHi.trim() || null,
        estimatedWeeks: Number(pathWeeks),
        coverImageUrl: pathCoverUrl.trim() || null,
        isPublished: pathPublished,
      };

      if (editingPathId) {
        const updated = await adminUpdateFitnessPath(editingPathId, payload);
        setFeedback({
          type: "success",
          text: `Updated Stage ${updated.stageNumber} path "${updated.titleEn}".`,
        });
      } else {
        const created = await adminCreateFitnessPath(payload);
        setFeedback({
          type: "success",
          text: `Created Stage ${created.stageNumber} path "${created.titleEn}".`,
        });
      }
      resetPathForm();
      await onCatalogMutated();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save progression path.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeletePath(pathId: string, title: string) {
    setBusy(true);
    setFeedback(null);
    try {
      await adminDeleteFitnessPath(pathId);
      if (editingPathId === pathId) {
        resetPathForm();
      }
      setFeedback({ type: "success", text: `Deleted workspace path "${title}".` });
      await onCatalogMutated();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete progression path.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveLesson(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const formattedSectionsEn = sectionsEn.map((s) => {
        const cues = s.cuesText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        return {
          heading: s.heading,
          body: s.body,
          ...(cues.length > 0 ? { cues } : {}),
        };
      });

      const formattedSectionsHi = sectionsHi.map((s) => {
        const cues = s.cuesText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        return {
          heading: s.heading,
          body: s.body,
          ...(cues.length > 0 ? { cues } : {}),
        };
      });

      const contraindicationsEn = lessonContraEnText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const contraindicationsHi = lessonContraHiText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const payload = {
        pathId: lessonPathId || null,
        primaryPrerequisiteId: lessonPrereqId || null,
        requiresMasteryOfPrerequisite: lessonRequiresPrereqMastery,
        stepOrder: Number(lessonStepOrder),
        discipline: lessonDiscipline,
        yogaSubModule:
          lessonDiscipline === "YOGA" ? (lessonYogaSubModule ?? "ASANA") : null,
        style: lessonStyle,
        category: lessonCategory,
        practiceGroup: lessonPracticeGroup,
        difficulty: lessonDifficulty,
        supervisionLevel: lessonSupervision,
        durationMinutes: Number(lessonDuration),
        sanskritOrAltName: lessonSanskrit.trim() || null,
        titleEn: lessonTitleEn,
        titleHi: lessonTitleHi,
        subtitleEn: lessonSubtitleEn,
        subtitleHi: lessonSubtitleHi,
        youtubeVideoId: lessonYoutubeInput,
        anatomyImageUrl: lessonAnatomyImageUrl.trim() || null,
        targetMusclesPrimary: lessonPrimaryMuscles,
        targetMusclesSecondary: lessonSecondaryMuscles,
        targetOrgans: lessonOrgans,
        targetChakras: lessonChakras,
        contraindicationsEn,
        contraindicationsHi,
        counterposeSlug: lessonCounterposeSlug || null,
        complementarySlugs: lessonComplementarySlugs,
        readerSectionsEn: formattedSectionsEn,
        readerSectionsHi: formattedSectionsHi,
        audioUrlEn: lessonAudioUrlEn.trim() || null,
        audioUrlHi: lessonAudioUrlHi.trim() || null,
        isPublished: lessonPublished,
      };

      const saved = editingLessonId
        ? await adminUpdateFitnessLesson(editingLessonId, payload)
        : await adminCreateFitnessLesson(payload);

      setEditingLessonId(saved.id);
      setFeedback({
        type: "success",
        text: `${editingLessonId ? "Updated" : "Published"} lesson "${saved.titleEn}" (${saved.youtubeVideoId}).`,
      });
      await onCatalogMutated(saved);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save studio lesson.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteLesson(lessonId: string, title: string) {
    setBusy(true);
    setFeedback(null);
    try {
      await adminDeleteFitnessLesson(lessonId);
      if (editingLessonId === lessonId) {
        setEditingLessonId(null);
      }
      setFeedback({ type: "success", text: `Deleted workspace lesson "${title}".` });
      await onCatalogMutated();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete lesson.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Admin Content Studio"
      data-testid="fitness-admin-studio"
      className="space-y-6 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900/60 dark:shadow-2xl"
    >
      <div className="flex flex-col gap-4 border-b border-stone-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-stone-800">
        <div>
          <span className="rounded-full border border-stone-300 bg-stone-100 px-3 py-0.5 text-[11px] font-semibold text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200">
            Studio Admin • 6-Stage Curriculum Authoring
          </span>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 dark:text-white">
            Curriculum Stage &amp; Class Authoring Studio
          </h2>
          <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
            Configure progressive stages, prerequisite mastery gates, supervision safety tiers,
            Chakra/Nadi mappings, contra-indications, counterposes, and cross-discipline bridges.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-stone-300 bg-stone-100 p-1 text-xs font-semibold dark:border-stone-700 dark:bg-stone-950">
          <button
            type="button"
            onClick={() => setActiveEntityTab("lessons")}
            className={`rounded-full px-4 py-1.5 transition ${
              activeEntityTab === "lessons"
                ? "bg-amber-400 text-stone-950 shadow-sm"
                : "text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
            }`}
          >
            Lessons ({lessons.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveEntityTab("paths")}
            className={`rounded-full px-4 py-1.5 transition ${
              activeEntityTab === "paths"
                ? "bg-amber-400 text-stone-950 shadow-sm"
                : "text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
            }`}
          >
            Curriculum Stages ({paths.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "border-rose-500/40 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {activeEntityTab === "lessons" ? (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Lesson Authoring Form */}
          <form onSubmit={handleSaveLesson} className="space-y-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/90 px-4 py-3 dark:border-stone-800 dark:bg-stone-950/70">
              <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                {editingLessonId
                  ? `Editing Workspace Lesson (${editingLessonId.slice(0, 8)}…)`
                  : "Create New Workspace Lesson"}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={prefillSampleLesson}
                  className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-500/25 dark:border-amber-400/40 dark:text-amber-200"
                >
                  Prefill Sample Hatha Lesson
                </button>
                {editingLessonId && (
                  <button
                    type="button"
                    onClick={() => setEditingLessonId(null)}
                    className="rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-transparent dark:text-stone-300 dark:hover:bg-stone-800"
                  >
                    Switch to Create New
                  </button>
                )}
              </div>
            </div>

            {/* Discipline, Conditional Yoga Sub-Module, Style, Category, Difficulty */}
            <div
              className={`grid gap-3 ${
                lessonDiscipline === "YOGA" ? "sm:grid-cols-5" : "sm:grid-cols-4"
              }`}
            >
              <div>
                <label className={LABEL_CLASS}>Discipline</label>
                <select
                  data-testid="admin-lesson-discipline-select"
                  value={lessonDiscipline}
                  onChange={(e) =>
                    handleLessonDisciplineChange(e.target.value as FitnessDiscipline)
                  }
                  className={INPUT_CLASS}
                >
                  {FITNESS_DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              {lessonDiscipline === "YOGA" && (
                <div>
                  <label className={LABEL_CLASS}>Yoga Sub-Module *</label>
                  <select
                    required
                    data-testid="admin-lesson-yoga-submodule-select"
                    value={lessonYogaSubModule ?? "ASANA"}
                    onChange={(e) =>
                      handleLessonYogaSubModuleChange(e.target.value as YogaSubModule)
                    }
                    className={INPUT_CLASS}
                  >
                    {YOGA_SUB_MODULES.map((sub) => (
                      <option key={sub} value={sub}>
                        {YOGA_SUBMODULE_CATALOG[sub].titleEn}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={LABEL_CLASS}>Style</label>
                <input
                  type="text"
                  required
                  value={lessonStyle}
                  onChange={(e) => setLessonStyle(e.target.value)}
                  placeholder="Classical Hatha / Bodyweight Skill"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Category</label>
                <input
                  type="text"
                  required
                  value={lessonCategory}
                  onChange={(e) => setLessonCategory(e.target.value)}
                  placeholder="Inversions / Balance"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Difficulty</label>
                <select
                  value={lessonDifficulty}
                  onChange={(e) => setLessonDifficulty(e.target.value as FitnessDifficulty)}
                  className={INPUT_CLASS}
                >
                  {FITNESS_DIFFICULTIES.map((diff) => (
                    <option key={diff} value={diff}>
                      {diff}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Practice Group & Supervision Level */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Classical Practice Group</label>
                <input
                  type="text"
                  required
                  list="canonical-practice-groups"
                  value={lessonPracticeGroup}
                  onChange={(e) => setLessonPracticeGroup(e.target.value)}
                  placeholder="e.g., Bandhas (Psychic Locks)"
                  className={INPUT_CLASS}
                />
                <datalist id="canonical-practice-groups">
                  {CANONICAL_PRACTICE_GROUPS.map((grp) => (
                    <option key={grp} value={grp} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className={LABEL_CLASS}>Supervision &amp; Safety Level</label>
                <select
                  value={lessonSupervision}
                  onChange={(e) =>
                    setLessonSupervision(e.target.value as FitnessSupervisionLevel)
                  }
                  className={INPUT_CLASS}
                >
                  {FITNESS_SUPERVISION_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Progression Path, Step Order, Duration */}
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Guided Program / Path (optional)</label>
                <select
                  value={lessonPathId}
                  onChange={(e) => setLessonPathId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">— Standalone Studio Session —</option>
                  {compatibleLessonPaths.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{formatFitnessHierarchyBreadcrumb(p, "en")}] {p.titleEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Step Order</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={lessonStepOrder}
                  onChange={(e) => setLessonStepOrder(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Duration (min)</label>
                <input
                  type="number"
                  min={1}
                  max={360}
                  required
                  value={lessonDuration}
                  onChange={(e) => setLessonDuration(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Primary Prerequisite, Hard Gate Checkbox & Sanskrit Name */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Primary Prerequisite Pose / Bandha</label>
                <select
                  value={lessonPrereqId}
                  onChange={(e) => setLessonPrereqId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">— Foundational Entry Pose (No Prerequisite) —</option>
                  {lessons
                    .filter((item) => item.id !== editingLessonId)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {formatFitnessHierarchyBreadcrumb(item, "en")} • Step {item.stepOrder}:{" "}
                        {item.titleEn}
                      </option>
                    ))}
                </select>

                <label className="mt-2 inline-flex items-center gap-2 text-[11px] font-medium text-stone-700 dark:text-stone-300">
                  <input
                    type="checkbox"
                    checked={lessonRequiresPrereqMastery}
                    onChange={(e) => setLessonRequiresPrereqMastery(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-amber-500"
                  />
                  Enforce hard prerequisite mastery gate before active practice logging
                </label>
              </div>
              <div>
                <label className={LABEL_CLASS}>Sanskrit / Technical Name</label>
                <input
                  type="text"
                  value={lessonSanskrit}
                  onChange={(e) => setLessonSanskrit(e.target.value)}
                  placeholder="e.g., सालम्ब शीर्षासन • Salamba Sirshasana"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Bilingual Titles & Subtitles */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Title (English)</label>
                <input
                  type="text"
                  required
                  value={lessonTitleEn}
                  onChange={(e) => setLessonTitleEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>शीर्षक (हिन्दी)</label>
                <input
                  type="text"
                  required
                  value={lessonTitleHi}
                  onChange={(e) => setLessonTitleHi(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Subtitle (English)</label>
                <input
                  type="text"
                  required
                  value={lessonSubtitleEn}
                  onChange={(e) => setLessonSubtitleEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>उपशीर्षक (हिन्दी)</label>
                <input
                  type="text"
                  required
                  value={lessonSubtitleHi}
                  onChange={(e) => setLessonSubtitleHi(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Contra-indications, Counterpose & Cross-Discipline Bridges */}
            <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/90 p-4 dark:border-stone-800 dark:bg-stone-950/70">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>
                    Contra-indications (English — one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={lessonContraEnText}
                    onChange={(e) => setLessonContraEnText(e.target.value)}
                    placeholder="Avoid with uncontrolled hypertension or glaucoma..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    सावधानियाँ / निषेध (हिन्दी — प्रति पंक्ति एक)
                  </label>
                  <textarea
                    rows={3}
                    value={lessonContraHiText}
                    onChange={(e) => setLessonContraHiText(e.target.value)}
                    placeholder="अनियंत्रित उच्च रक्तचाप या ग्लूकोमा में अभ्यास न करें..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Recommended Counterpose Lesson</label>
                  <select
                    value={lessonCounterposeSlug}
                    onChange={(e) => setLessonCounterposeSlug(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="">— None —</option>
                    {lessons.map((item) => (
                      <option key={item.id} value={item.slug}>
                        {item.titleEn} ({item.slug})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className={LABEL_CLASS}>
                    Complementary / Cross-Discipline Bridges ({lessonComplementarySlugs.length})
                  </span>
                  <div className="mt-1.5 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {lessons.map((item) => {
                      const active = lessonComplementarySlugs.includes(item.slug);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleComplementarySlug(item.slug)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                            active
                              ? "border-violet-500 bg-violet-500/20 text-violet-900 dark:border-violet-400 dark:text-violet-100"
                              : "border-stone-300 bg-white text-stone-600 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400"
                          }`}
                        >
                          [{formatFitnessHierarchyBreadcrumb(item, "en")}] {item.titleEn}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* YouTube URL / ID + Live Preview & Optional Media URLs */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50/90 p-4 dark:border-stone-800 dark:bg-stone-950/80">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-amber-800 dark:text-amber-200">
                      YouTube URL or 11-Char Video ID
                    </label>
                    <input
                      type="text"
                      required
                      value={lessonYoutubeInput}
                      onChange={(e) => setLessonYoutubeInput(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... or 11-char ID"
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                    />
                    <p className="mt-1 font-mono text-[11px] text-stone-600 dark:text-stone-400">
                      Normalized ID:{" "}
                      {previewYoutubeId ? (
                        <span className="text-emerald-700 dark:text-emerald-300">
                          {previewYoutubeId}
                        </span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400">
                          Invalid YouTube URL / ID
                        </span>
                      )}
                    </p>
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Custom 2D/3D Anatomy Image URL (optional)</label>
                    <input
                      type="url"
                      value={lessonAnatomyImageUrl}
                      onChange={(e) => setLessonAnatomyImageUrl(e.target.value)}
                      placeholder="https://.../anatomy-plate.png"
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-stone-600 dark:text-stone-400">
                        Hindi Audio URL (optional)
                      </label>
                      <input
                        type="url"
                        value={lessonAudioUrlHi}
                        onChange={(e) => setLessonAudioUrlHi(e.target.value)}
                        placeholder="https://.../hi.mp3"
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-600 dark:text-stone-400">
                        English Audio URL (optional)
                      </label>
                      <input
                        type="url"
                        value={lessonAudioUrlEn}
                        onChange={(e) => setLessonAudioUrlEn(e.target.value)}
                        placeholder="https://.../en.mp3"
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-stone-200 bg-black dark:border-stone-800">
                  {previewYoutubeId ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${previewYoutubeId}?rel=0&modestbranding=1`}
                      title="Admin YouTube Preview"
                      className="aspect-video w-full border-0"
                    />
                  ) : (
                    <div className="flex aspect-video items-center justify-center p-4 text-center text-xs text-stone-400">
                      Paste a valid YouTube URL or 11-character ID for instant embed preview
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Interactive Anatomy + Chakra/Nadi Multi-Select Chips */}
            <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/90 p-4 dark:border-stone-800 dark:bg-stone-950/70">
              <div>
                <div className="text-xs font-semibold text-orange-800 dark:text-orange-200">
                  Primary Muscles ({lessonPrimaryMuscles.length} selected)
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CANONICAL_MUSCLE_KEYS.map((key) => {
                    const active = lessonPrimaryMuscles.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleMuscle(key, "primary")}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-orange-500 bg-orange-500/20 text-orange-900 dark:border-orange-400 dark:bg-orange-500/25 dark:text-orange-100"
                            : "border-stone-300 bg-white text-stone-600 hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400 dark:hover:border-stone-600"
                        }`}
                      >
                        {CANONICAL_MUSCLE_CATALOG[key].labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-sky-800 dark:text-sky-200">
                  Secondary Muscles ({lessonSecondaryMuscles.length} selected)
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CANONICAL_MUSCLE_KEYS.map((key) => {
                    const active = lessonSecondaryMuscles.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleMuscle(key, "secondary")}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-sky-500 bg-sky-500/20 text-sky-900 dark:border-sky-400 dark:bg-sky-500/25 dark:text-sky-100"
                            : "border-stone-300 bg-white text-stone-600 hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400 dark:hover:border-stone-600"
                        }`}
                      >
                        {CANONICAL_MUSCLE_CATALOG[key].labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                  Targeted Organs &amp; Systems ({lessonOrgans.length} selected)
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CANONICAL_ORGAN_KEYS.map((key) => {
                    const active = lessonOrgans.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleOrgan(key)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-emerald-500 bg-emerald-500/20 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100"
                            : "border-stone-300 bg-white text-stone-600 hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400 dark:hover:border-stone-600"
                        }`}
                      >
                        {CANONICAL_ORGAN_CATALOG[key].labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-violet-800 dark:text-violet-200">
                  Target Chakras &amp; Nadis ({lessonChakras.length} selected)
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CANONICAL_CHAKRA_KEYS.map((key) => {
                    const active = lessonChakras.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleChakra(key)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-violet-500 bg-violet-500/20 text-violet-950 dark:border-violet-400 dark:bg-violet-500/25 dark:text-violet-100"
                            : "border-stone-300 bg-white text-stone-600 hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400 dark:hover:border-stone-600"
                        }`}
                      >
                        {CANONICAL_CHAKRA_CATALOG[key].labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bilingual Kindle Reader Sections Editor */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/90 p-4 dark:border-stone-800 dark:bg-stone-950/70">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-200">
                    English Kindle Sections ({sectionsEn.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSectionsEn((prev) => [
                        ...prev,
                        {
                          heading: `${prev.length + 1}. Breathing Synchronization`,
                          body: "",
                          cuesText: "",
                        },
                      ])
                    }
                    className="rounded-full border border-stone-300 bg-white px-2.5 py-0.5 text-[11px] text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-transparent dark:text-stone-200 dark:hover:bg-stone-800"
                  >
                    + Add Section
                  </button>
                </div>

                {sectionsEn.map((sec, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        required
                        value={sec.heading}
                        onChange={(e) =>
                          setSectionsEn((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, heading: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Section Heading"
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
                      />
                      {sectionsEn.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSectionsEn((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs text-rose-600 hover:text-rose-500 dark:text-rose-400 dark:hover:text-rose-300"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={sec.body}
                      onChange={(e) =>
                        setSectionsEn((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, body: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="Kindle chapter body text..."
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-800 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
                    />
                    <textarea
                      rows={2}
                      value={sec.cuesText}
                      onChange={(e) =>
                        setSectionsEn((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, cuesText: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="Optional cues (one cue per line)"
                      className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] text-stone-700 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-300"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/90 p-4 dark:border-stone-800 dark:bg-stone-950/70">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-200">
                    हिन्दी किंडल अनुभाग ({sectionsHi.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSectionsHi((prev) => [
                        ...prev,
                        {
                          heading: `${prev.length + 1}. श्वसन समन्वय`,
                          body: "",
                          cuesText: "",
                        },
                      ])
                    }
                    className="rounded-full border border-stone-300 bg-white px-2.5 py-0.5 text-[11px] text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-transparent dark:text-stone-200 dark:hover:bg-stone-800"
                  >
                    + अनुभाग जोड़ें
                  </button>
                </div>

                {sectionsHi.map((sec, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        required
                        value={sec.heading}
                        onChange={(e) =>
                          setSectionsHi((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, heading: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="अनुभाग शीर्षक"
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
                      />
                      {sectionsHi.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSectionsHi((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs text-rose-600 hover:text-rose-500 dark:text-rose-400 dark:hover:text-rose-300"
                        >
                          हटाएँ
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={sec.body}
                      onChange={(e) =>
                        setSectionsHi((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, body: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="विस्तृत हिन्दी पठन सामग्री..."
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-800 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
                    />
                    <textarea
                      rows={2}
                      value={sec.cuesText}
                      onChange={(e) =>
                        setSectionsHi((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, cuesText: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="मुख्य संकेत (प्रति पंक्ति एक सूत्र)"
                      className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] text-stone-700 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-300"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300">
                <input
                  type="checkbox"
                  checked={lessonPublished}
                  onChange={(e) => setLessonPublished(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-amber-400"
                />
                Published to workspace members
              </label>

              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-amber-400 px-6 py-2.5 text-xs font-bold text-stone-950 shadow-lg transition hover:bg-amber-300 disabled:opacity-50"
              >
                {busy
                  ? "Saving..."
                  : editingLessonId
                    ? "Update Workspace Lesson"
                    : "Publish Lesson & Open in Studio"}
              </button>
            </div>
          </form>

          {/* Existing Catalog Sidebar */}
          <div className="space-y-3 lg:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Catalog Lessons (Global + Workspace)
            </h3>
            <div className="max-h-[960px] space-y-2.5 overflow-y-auto pr-1">
              {lessons.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-stone-200 bg-stone-50/90 p-3.5 dark:border-stone-800 dark:bg-stone-950/80"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] text-amber-800 dark:text-amber-300">
                          {formatFitnessHierarchyBreadcrumb(item, "en")} • Step {item.stepOrder}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            item.isGlobal
                              ? "border-stone-300 bg-white text-stone-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400"
                              : "border-teal-600/40 bg-teal-500/15 text-teal-800 dark:border-teal-400/40 dark:text-teal-200"
                          }`}
                        >
                          {item.isGlobal ? "Global Seed" : "Workspace"}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-bold text-stone-900 dark:text-white">
                        {item.titleEn}
                      </div>
                      <div className="text-[11px] text-stone-600 dark:text-stone-400">
                        {item.practiceGroup}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.isGlobal ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void loadLessonIntoEditor(item, true)}
                        className="rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-semibold text-stone-700 hover:border-amber-500/50 hover:text-amber-800 dark:border-stone-700 dark:bg-transparent dark:text-stone-200 dark:hover:border-amber-400/50 dark:hover:text-amber-200"
                      >
                        Clone to Workspace
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void loadLessonIntoEditor(item, false)}
                          className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-500/25 dark:border-amber-400/40 dark:text-amber-200"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteLesson(item.id, item.titleEn)}
                          className="rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ---------------- Curriculum Stages / Paths Tab ---------------- */
        <div className="grid gap-8 lg:grid-cols-12">
          <form onSubmit={handleSavePath} className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-stone-50/90 px-4 py-3 dark:border-stone-800 dark:bg-stone-950/70">
              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                {editingPathId
                  ? "Edit Workspace Curriculum Stage / Path"
                  : "Create Workspace Curriculum Stage / Path"}
              </span>
              {editingPathId && (
                <button
                  type="button"
                  onClick={resetPathForm}
                  className="rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] text-stone-700 dark:border-stone-700 dark:bg-transparent dark:text-stone-300"
                >
                  Create New Instead
                </button>
              )}
            </div>

            <div
              className={`grid gap-3 ${
                pathDiscipline === "YOGA" ? "sm:grid-cols-6" : "sm:grid-cols-5"
              }`}
            >
              <div>
                <label className={LABEL_CLASS}>Order #</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={pathStageNumber}
                  onChange={(e) => setPathStageNumber(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Discipline</label>
                <select
                  data-testid="admin-path-discipline-select"
                  value={pathDiscipline}
                  onChange={(e) =>
                    handlePathDisciplineChange(e.target.value as FitnessDiscipline)
                  }
                  className={INPUT_CLASS}
                >
                  {FITNESS_DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              {pathDiscipline === "YOGA" && (
                <div>
                  <label className={LABEL_CLASS}>Yoga Sub-Module *</label>
                  <select
                    required
                    data-testid="admin-path-yoga-submodule-select"
                    value={pathYogaSubModule ?? "ASANA"}
                    onChange={(e) =>
                      setPathYogaSubModule(e.target.value as YogaSubModule)
                    }
                    className={INPUT_CLASS}
                  >
                    {YOGA_SUB_MODULES.map((sub) => (
                      <option key={sub} value={sub}>
                        {YOGA_SUBMODULE_CATALOG[sub].titleEn}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className={LABEL_CLASS}>Style</label>
                <input
                  type="text"
                  required
                  value={pathStyle}
                  onChange={(e) => setPathStyle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Difficulty</label>
                <select
                  value={pathDifficulty}
                  onChange={(e) => setPathDifficulty(e.target.value as FitnessDifficulty)}
                  className={INPUT_CLASS}
                >
                  {FITNESS_DIFFICULTIES.map((diff) => (
                    <option key={diff} value={diff}>
                      {diff}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Weeks</label>
                <input
                  type="number"
                  min={1}
                  max={104}
                  required
                  value={pathWeeks}
                  onChange={(e) => setPathWeeks(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Prerequisite Curriculum Stage (optional)</label>
              <select
                value={pathPrerequisiteId}
                onChange={(e) => setPathPrerequisiteId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">— Entry Stage (No Prior Stage Required) —</option>
                {paths
                  .filter((p) => p.id !== editingPathId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      Stage {p.stageNumber}: {p.titleEn}
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Path Title (EN)</label>
                <input
                  type="text"
                  required
                  value={pathTitleEn}
                  onChange={(e) => setPathTitleEn(e.target.value)}
                  placeholder="e.g., Stage 4: Hatha Arm Balance Progression"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>पथ शीर्षक (HI)</label>
                <input
                  type="text"
                  required
                  value={pathTitleHi}
                  onChange={(e) => setPathTitleHi(e.target.value)}
                  placeholder="उदा., चरण 4: हठ बाहु-संतुलन प्रगति पथ"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Description (EN)</label>
              <textarea
                rows={2}
                required
                value={pathDescEn}
                onChange={(e) => setPathDescEn(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>विवरण (HI)</label>
              <textarea
                rows={2}
                required
                value={pathDescHi}
                onChange={(e) => setPathDescHi(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Pedagogical Focus (EN, optional)</label>
                <input
                  type="text"
                  value={pathPedagogicalEn}
                  onChange={(e) => setPathPedagogicalEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>शैक्षणिक उद्देश्य (HI, optional)</label>
                <input
                  type="text"
                  value={pathPedagogicalHi}
                  onChange={(e) => setPathPedagogicalHi(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Cover Image URL (optional)</label>
              <input
                type="url"
                value={pathCoverUrl}
                onChange={(e) => setPathCoverUrl(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300">
                <input
                  type="checkbox"
                  checked={pathPublished}
                  onChange={(e) => setPathPublished(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-amber-400"
                />
                Published
              </label>
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-amber-400 px-6 py-2.5 text-xs font-bold text-stone-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                {busy ? "Saving..." : editingPathId ? "Update Stage" : "Create Curriculum Stage"}
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Active Curriculum Stages &amp; Paths
            </h3>
            {paths.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-stone-200 bg-stone-50/90 p-4 dark:border-stone-800 dark:bg-stone-950/80"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
                    {formatFitnessHierarchyBreadcrumb(p, "en")} • {p.lessonCount} steps
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      p.isGlobal
                        ? "border-stone-300 bg-white text-stone-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400"
                        : "border-teal-600/40 bg-teal-500/15 text-teal-800 dark:border-teal-400/40 dark:text-teal-200"
                    }`}
                  >
                    {p.isGlobal ? "Global Seed" : "Workspace"}
                  </span>
                </div>
                <div className="mt-1 text-sm font-bold text-stone-900 dark:text-white">
                  {p.titleEn}
                </div>
                <div className="text-xs text-stone-600 dark:text-stone-400">{p.titleHi}</div>

                {!p.isGlobal && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPathId(p.id);
                        setPathStageNumber(String(p.stageNumber));
                        setPathPrerequisiteId(p.prerequisitePathId ?? "");
                        setPathDiscipline(p.discipline);
                        setPathYogaSubModule(
                          p.discipline === "YOGA" ? (p.yogaSubModule ?? "ASANA") : null,
                        );
                        setPathStyle(p.style);
                        setPathDifficulty(p.difficulty);
                        setPathTitleEn(p.titleEn);
                        setPathTitleHi(p.titleHi);
                        setPathDescEn(p.descriptionEn);
                        setPathDescHi(p.descriptionHi);
                        setPathPedagogicalEn(p.pedagogicalFocusEn ?? "");
                        setPathPedagogicalHi(p.pedagogicalFocusHi ?? "");
                        setPathWeeks(String(p.estimatedWeeks));
                        setPathCoverUrl(p.coverImageUrl ?? "");
                        setPathPublished(p.isPublished);
                      }}
                      className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-400/40 dark:text-amber-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDeletePath(p.id, p.titleEn)}
                      className="rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
