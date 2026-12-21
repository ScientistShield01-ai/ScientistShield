"use client";

import type {
  FitnessLanguage,
  FitnessLessonDetail,
  FitnessPublicShowcaseResponse,
} from "@repo/contracts";
import Link from "next/link";
import { useState } from "react";
import { AnatomyVisualizer } from "./anatomy-visualizer";
import { KindleSpeechifyReader } from "./kindle-speechify-reader";
import { YoutubeStudioPlayer } from "./youtube-studio-player";

interface PublicFitnessShowcaseProps {
  showcase: FitnessPublicShowcaseResponse | null;
}

export function PublicFitnessShowcase({ showcase }: PublicFitnessShowcaseProps) {
  const [language, setLanguage] = useState<FitnessLanguage>("hi");
  const [theaterMode, setTheaterMode] = useState(false);

  const sampleLessons = showcase?.sampleLessons ?? [];
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    showcase?.featuredLesson?.id ?? sampleLessons[0]?.id ?? "",
  );

  const activeSample: FitnessLessonDetail | null =
    sampleLessons.find((item) => item.id === selectedLessonId) ??
    showcase?.featuredLesson ??
    sampleLessons[0] ??
    null;

  const yogaPath =
    showcase?.paths.find((p) => p.discipline === "YOGA") ?? showcase?.paths[0] ?? null;

  return (
    <div className="min-h-screen bg-[#0C0F14] text-stone-100">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-30 border-b border-stone-800/80 bg-[#0C0F14]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-xs font-bold tracking-wide text-amber-200 transition hover:bg-amber-500/20"
            >
              ScientistShield
            </Link>
            <span className="text-stone-600">/</span>
            <span className="font-serif text-base font-semibold tracking-tight text-stone-100">
              Fitness Studio — Yoga, Calisthenics &amp; Meditation
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-full border border-stone-700 bg-stone-900 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLanguage("hi")}
                className={`rounded-full px-3 py-1 transition ${
                  language === "hi"
                    ? "bg-amber-400 text-stone-950"
                    : "text-stone-300 hover:text-white"
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded-full px-3 py-1 transition ${
                  language === "en"
                    ? "bg-amber-400 text-stone-950"
                    : "text-stone-300 hover:text-white"
                }`}
              >
                English
              </button>
            </div>

            <Link
              href="/login"
              className="rounded-full border border-stone-700 bg-stone-900 px-4 py-1.5 text-xs font-semibold text-stone-200 transition hover:border-amber-400/50 hover:text-white"
            >
              {language === "hi" ? "साइन इन" : "Sign In"}
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-amber-400 px-4 py-1.5 text-xs font-bold text-stone-950 shadow transition hover:bg-amber-300"
            >
              {language === "hi" ? "निःशुल्क अभ्यास शुरू करें" : "Start Practicing"}
            </Link>
          </div>
        </div>
      </header>

      {/* Glo-Style Editorial Hero */}
      <section className="relative overflow-hidden border-b border-stone-800/80 bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.14),_rgba(13,148,136,0.08),_transparent_70%)] px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/10 px-4 py-1 text-xs font-semibold tracking-wider text-amber-200">
            {language === "hi"
              ? "ग्लो-प्रेरित इंटरैक्टिव साधना • किंडल + स्पीचिफ़ाई द्विभाषी रीडर"
              : "Glo-Inspired Mindful Movement • Bilingual Kindle + Speechify Studio"}
          </span>

          <h1 className="mx-auto mt-5 max-w-4xl font-serif text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            {language === "hi"
              ? "प्राथमिक आसन से शीर्षासन और हैंडस्टैंड सिद्धि तक की सचेत यात्रा"
              : "From Primary Foundation to Shirshasana & Handstand Mastery"}
          </h1>

          <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-stone-300 sm:text-lg">
            {language === "hi"
              ? "हठ योग, कैलिस्थेनिक्स कौशल और प्राणायाम-ध्यान का एक शांत डिजिटल स्टूडियो—जहाँ प्रत्येक आसन में लाइव शब्द-दर-शब्द ऑडियो हाइलाइटिंग रीडर (हिन्दी एवं English) और 2D/3D मांसपेशी व अंग मानचित्र शामिल है।"
              : "A calm, editorial sanctuary uniting classical Hatha Yoga progressions, bodyweight Calisthenics skill trees, and Pranayama meditation—with live word-by-word Hindi/English audio reading and 2D/3D anatomical visualization."}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/dashboard/fitness"
              className="rounded-full bg-amber-400 px-7 py-3 text-sm font-bold text-stone-950 shadow-lg shadow-amber-500/15 transition hover:bg-amber-300"
            >
              {language === "hi" ? "स्टूडियो में प्रवेश करें →" : "Enter Interactive Studio →"}
            </Link>
            <Link
              href="/register"
              className="rounded-full border border-stone-700 bg-stone-900/80 px-7 py-3 text-sm font-semibold text-stone-100 transition hover:border-teal-400/50 hover:text-teal-200"
            >
              {language === "hi" ? "नया अकाउंट बनाएँ" : "Create Free Account"}
            </Link>
            <a
              href="#live-reader-preview"
              className="rounded-full border border-teal-500/35 bg-teal-500/10 px-6 py-3 text-sm font-semibold text-teal-200 transition hover:bg-teal-500/20"
            >
              {language === "hi" ? "लाइव किंडल रीडर आज़माएँ" : "Try Live Reader Below"}
            </a>
          </div>
        </div>

        {/* 3 Sub-Module Pillars */}
        <div className="mx-auto mt-14 grid max-w-6xl gap-5 md:grid-cols-3">
          <article className="rounded-3xl border border-amber-500/25 bg-stone-900/65 p-6 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-xs font-bold text-amber-200">
                01 • YOGA
              </span>
              <span className="font-mono text-xs text-stone-400">
                {showcase?.disciplineCounts.YOGA ?? 4}{" "}
                {language === "hi" ? "चरणबद्ध आसन" : "Guided Steps"}
              </span>
            </div>
            <h2 className="mt-4 font-serif text-xl font-bold text-white">
              {language === "hi" ? "शास्त्रीय हठ योग प्रगति" : "Classical Hatha Yoga"}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-300">
              {language === "hi"
                ? "बालासन और अधोमुख श्वानासन की नींव से डॉल्फिन आसन होते हुए बिना गर्दन पर दबाव डाले सुरक्षित सालम्ब शीर्षासन तक पहुँचें।"
                : "Progress safely from Child's & Downward-Facing Dog through Dolphin serratus prep into crown-light Salamba Shirshasana."}
            </p>
          </article>

          <article className="rounded-3xl border border-teal-500/25 bg-stone-900/65 p-6 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-0.5 text-xs font-bold text-teal-200">
                02 • CALISTHENICS
              </span>
              <span className="font-mono text-xs text-stone-400">
                {showcase?.disciplineCounts.CALISTHENICS ?? 4}{" "}
                {language === "hi" ? "कौशल चरण" : "Skill Stages"}
              </span>
            </div>
            <h2 className="mt-4 font-serif text-xl font-bold text-white">
              {language === "hi" ? "कैलिस्थेनिक्स कौशल वृक्ष" : "Calisthenics Skill Mastery"}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-300">
              {language === "hi"
                ? "स्कैपुलर पुश-अप्स, हॉलो बॉडी होल्ड, एलिवेटेड पाइक और चेस्ट-टू-वॉल संरेखण से स्वतंत्र फ्रीस्टैंडिंग हैंडस्टैंड सीखें।"
                : "Build strict hollow-body tension, vertical pike pressing power, chest-to-wall stacking, and freestanding fingertip balance."}
            </p>
          </article>

          <article className="rounded-3xl border border-indigo-500/25 bg-stone-900/65 p-6 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-3 py-0.5 text-xs font-bold text-indigo-200">
                03 • MEDITATION
              </span>
              <span className="font-mono text-xs text-stone-400">
                {showcase?.disciplineCounts.MEDITATION ?? 2}{" "}
                {language === "hi" ? "ध्यान सत्र" : "Contemplations"}
              </span>
            </div>
            <h2 className="mt-4 font-serif text-xl font-bold text-white">
              {language === "hi" ? "प्राणायाम एवं अजपा ध्यान" : "Pranayama & Dhyana"}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-300">
              {language === "hi"
                ? "नाड़ी शोधन द्वारा स्वायत्त तंत्रिका तंत्र को संतुलित करें और सोऽहम् श्वास-साक्षी ध्यान में गहरी मानसिक शांति पाएँ।"
                : "Balance autonomic tone with Nadi Shodhana breathwork before resting in effortless Soham breath-witness meditation."}
            </p>
          </article>
        </div>
      </section>

      {/* Visual Hatha Yoga Progression Timeline (Primary Pose -> Shirshasana) */}
      {yogaPath && (
        <section className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
                {language === "hi"
                  ? "संरचित प्रगति पथ • प्राथमिक आसन से लक्ष्य सिद्धि"
                  : "Structured Progression Architecture • Primary Pose to Mastery"}
              </span>
              <h2 className="mt-1 font-serif text-3xl font-bold text-white">
                {language === "hi" ? yogaPath.titleHi : yogaPath.titleEn}
              </h2>
              <p className="mt-2 max-w-3xl text-sm text-stone-300">
                {language === "hi" ? yogaPath.descriptionHi : yogaPath.descriptionEn}
              </p>
            </div>
            <span className="font-mono text-xs text-stone-400">
              {yogaPath.estimatedWeeks} {language === "hi" ? "सप्ताह की यात्रा" : "Weeks Guided"} •{" "}
              {yogaPath.steps.length} {language === "hi" ? "चरण" : "Stages"}
            </span>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {yogaPath.steps.map((step, index) => {
              const isFinalMastery = index === yogaPath.steps.length - 1;
              return (
                <div
                  key={step.id}
                  className={`relative flex flex-col justify-between rounded-3xl border p-5 transition ${
                    isFinalMastery
                      ? "border-amber-400/50 bg-gradient-to-b from-amber-500/15 to-stone-900/90 shadow-lg shadow-amber-950/30"
                      : "border-stone-800 bg-stone-900/60"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                        {index === 0
                          ? language === "hi"
                            ? "चरण 1 • प्राथमिक आधार"
                            : "Step 1 • Primary Pose"
                          : isFinalMastery
                            ? language === "hi"
                              ? `चरण ${step.stepOrder} • लक्ष्य सिद्धि`
                              : `Step ${step.stepOrder} • Mastery Target`
                            : language === "hi"
                              ? `चरण ${step.stepOrder} • प्रगति`
                              : `Step ${step.stepOrder} • Progression`}
                      </span>
                      <span className="font-mono text-[11px] text-stone-400">
                        {step.durationMinutes}m
                      </span>
                    </div>

                    <h3 className="mt-3 font-serif text-lg font-bold text-white">
                      {language === "hi" ? step.titleHi : step.titleEn}
                    </h3>
                    {step.sanskritOrAltName && (
                      <p className="mt-0.5 text-[11px] font-medium text-amber-200/80">
                        {step.sanskritOrAltName}
                      </p>
                    )}
                    <p className="mt-2 text-xs leading-relaxed text-stone-300">
                      {language === "hi" ? step.subtitleHi : step.subtitleEn}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-stone-800/80 pt-3 text-[11px] text-stone-400">
                    {step.primaryPrerequisite ? (
                      <span>
                        {language === "hi" ? "पूर्व-आवश्यक: " : "Requires: "}
                        <strong className="text-stone-200">
                          {language === "hi"
                            ? step.primaryPrerequisite.titleHi
                            : step.primaryPrerequisite.titleEn}
                        </strong>
                      </span>
                    ) : (
                      <span className="text-emerald-300">
                        {language === "hi"
                          ? "✦ यहाँ से यात्रा आरंभ करें"
                          : "✦ Entry Foundation Pose"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Live Preview: YouTube Player + Kindle/Speechify Reader + 2D/3D Anatomy */}
      <section
        id="live-reader-preview"
        className="border-t border-stone-800/80 bg-stone-950/60 px-6 py-16"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-teal-300">
                {language === "hi"
                  ? "लाइव इंटरैक्टिव स्टूडियो पूर्वावलोकन (GET /api/v1/fitness/public-showcase)"
                  : "Live Interactive Studio Preview (GET /api/v1/fitness/public-showcase)"}
              </span>
              <h2 className="mt-1 font-serif text-3xl font-bold text-white">
                {language === "hi"
                  ? "किंडल + स्पीचिफ़ाई रीडर और 2D/3D शारीरिक मानचित्र का अनुभव करें"
                  : "Experience the Bilingual Kindle Reader & 2D/3D Anatomy Map"}
              </h2>
            </div>

            {sampleLessons.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {sampleLessons.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setSelectedLessonId(sample.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      activeSample?.id === sample.id
                        ? "border-amber-400 bg-amber-400 text-stone-950"
                        : "border-stone-700 bg-stone-900 text-stone-300 hover:border-stone-500"
                    }`}
                  >
                    [{sample.discipline}]{" "}
                    {language === "hi" ? sample.titleHi : sample.titleEn}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeSample ? (
            <div className="mt-8 space-y-6">
              <div
                className={`grid gap-6 ${
                  theaterMode ? "grid-cols-1" : "lg:grid-cols-12"
                }`}
              >
                <div className={theaterMode ? "col-span-1" : "lg:col-span-6"}>
                  <YoutubeStudioPlayer
                    youtubeVideoId={activeSample.youtubeVideoId}
                    title={language === "hi" ? activeSample.titleHi : activeSample.titleEn}
                    sanskritOrAltName={activeSample.sanskritOrAltName}
                    discipline={activeSample.discipline}
                    style={activeSample.style}
                    durationMinutes={activeSample.durationMinutes}
                    isTheaterMode={theaterMode}
                    onToggleTheaterMode={() => setTheaterMode((v) => !v)}
                    language={language}
                  />
                </div>

                <div className={theaterMode ? "col-span-1" : "lg:col-span-6"}>
                  <KindleSpeechifyReader
                    sectionsEn={activeSample.readerSectionsEn}
                    sectionsHi={activeSample.readerSectionsHi}
                    language={language}
                    onLanguageChange={setLanguage}
                    audioUrlEn={activeSample.audioUrlEn}
                    audioUrlHi={activeSample.audioUrlHi}
                    lessonTitleEn={activeSample.titleEn}
                    lessonTitleHi={activeSample.titleHi}
                    compactPreview={!theaterMode}
                  />
                </div>
              </div>

              <AnatomyVisualizer
                primaryMuscles={activeSample.targetMusclesPrimary}
                secondaryMuscles={activeSample.targetMusclesSecondary}
                targetOrgans={activeSample.targetOrgans}
                anatomyImageUrl={activeSample.anatomyImageUrl}
                language={language}
              />
            </div>
          ) : (
            <div className="mt-8 rounded-3xl border border-stone-800 bg-stone-900/50 p-8 text-center text-sm text-stone-400">
              Start the NestJS API gateway (<code className="font-mono">pnpm dev</code>) and run{" "}
              <code className="font-mono">pnpm db:seed</code> to explore the live interactive sample
              studio lesson here.
            </div>
          )}

          {/* Bottom CTA Banner */}
          <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-3xl border border-amber-500/30 bg-gradient-to-r from-stone-900 via-stone-900 to-teal-950/60 p-8 text-center sm:flex-row sm:text-left">
            <div>
              <h3 className="font-serif text-2xl font-bold text-white">
                {language === "hi"
                  ? "अपनी व्यक्तिगत साधना प्रगति और मास्टरी नोट्स सहेजने के लिए तैयार हैं?"
                  : "Ready to track your pose mastery, practice streak & personal notes?"}
              </h3>
              <p className="mt-1 text-sm text-stone-300">
                {language === "hi"
                  ? "सदस्य स्टूडियो में सभी 10+ द्विभाषी सत्र, प्रगति वृक्ष और अभ्यास डायरी अनलॉक करें।"
                  : "Sign in to unlock full progression trees, step-by-step mastery tracking, and bilingual practice journaling."}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                href="/login"
                className="rounded-full border border-stone-700 bg-stone-950 px-5 py-2.5 text-xs font-semibold text-stone-200 transition hover:border-amber-400/50"
              >
                {language === "hi" ? "साइन इन करें" : "Sign In"}
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-amber-400 px-6 py-2.5 text-xs font-bold text-stone-950 transition hover:bg-amber-300"
              >
                {language === "hi" ? "निःशुल्क शुरू करें →" : "Start Practicing →"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
