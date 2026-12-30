"use client";

import type { FitnessLessonCard } from "@repo/contracts";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BentoGrid } from "@/components/ui/primitives";
import { hathaYoga, type YogaTopic } from "./yoga-catalog";

const shortcuts: Record<string, string> = {
  ASANA: "Asana",
  PRANAYAMA: "Pranayama",
  MUDRA: "Mudra",
  BANDHA: "Bandha",
  MEDITATION: "Asana/Beginner/Meditation",
};

export function yogaUrl(groups: string[] = [], lesson?: string) {
  const params = new URLSearchParams({ discipline: "YOGA" });
  if (groups.length) params.set("group", groups.join("/"));
  if (lesson) params.set("lesson", lesson);
  return "?" + params.toString();
}

export function YogaHub({ lessons }: { lessons: FitnessLessonCard[] }) {
  const params = useSearchParams();
  const route = params.get("group") ?? shortcuts[params.get("sub") ?? ""] ?? "";
  const trail: YogaTopic[] = [hathaYoga];
  for (const label of route.split("/")) {
    const child = trail[trail.length - 1].children?.find((t) => t.label === label && t.children);
    if (!child) break;
    trail.push(child);
  }
  const labels = trail.slice(1).map((t) => t.label);
  const current = trail[trail.length - 1];
  const catalog = new Map(lessons.filter((l) => l.discipline === "YOGA").map((l) => [l.slug, l]));
  const heading = useRef<HTMLHeadingElement>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    setQuery("");
    heading.current?.focus({ preventScroll: true });
  }, [route]);

  const cards = current.children?.filter((t) =>
    [t.label, catalog.get(t.slug ?? "")?.titleEn, catalog.get(t.slug ?? "")?.titleHi]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <section className="mx-auto max-w-7xl space-y-6 py-5" aria-labelledby="yoga-title">
      <nav aria-label="Yoga navigation" className="flex flex-wrap items-center gap-1 text-sm">
        <Link className="rounded-xl bg-secondary px-3 py-2 text-ink-primary" href="?tab=search">Fitness</Link>
        {trail.map((item, index) => (
          <span key={item.label} className="inline-flex items-center gap-1">
            <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden />
            <Link href={yogaUrl(labels.slice(0, index))} aria-current={item === current ? "page" : undefined}
              className="rounded-xl bg-secondary px-3 py-2 font-semibold text-ink-primary">
              {index ? item.label : "Yoga"}
            </Link>
          </span>
        ))}
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 ref={heading} id="yoga-title" tabIndex={-1} className="break-words font-display text-3xl font-extrabold tracking-tight text-ink-primary sm:text-4xl">
          {current.label}
        </h2>
        <input type="search" aria-label="Search this group" placeholder="Search this group" value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full rounded-full border border-border-subtle bg-surface px-4 py-3 text-sm text-ink-primary placeholder:text-ink-muted sm:w-60" />
      </div>
      <BentoGrid className="grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
        {cards?.map((item) => {
          const lesson = catalog.get(item.slug ?? "");
          const href = item.children ? yogaUrl([...labels, item.label]) : lesson && yogaUrl(labels, lesson.slug);
          const content = (
            <>
              <div className="relative aspect-[2/1] overflow-hidden">
                <Image src={`/images/yoga/${item.photo}.webp`} fill unoptimized alt="" className="object-cover object-top" />
              </div>
              <div className="flex items-start justify-between gap-3 p-5">
                <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    {item.children ? "Explore" : lesson ? lesson.durationMinutes + " min" : "Unavailable"}
                  </p>
                  <h3 className="font-display text-xl font-bold text-ink-primary">{item.label}</h3>
                  {lesson && <p className="text-sm text-ink-secondary">{lesson.titleEn}</p>}
                </div>
                {href && <span className="rounded-full bg-module-fitness/20 p-2 text-ink-primary"><ArrowUpRight aria-hidden className="h-5 w-5" /></span>}
              </div>
            </>
          );
          const style = "ss-bento-card block min-w-0 overflow-hidden rounded-3xl border border-border-subtle bg-surface";
          return href ? (
            <Link key={item.label} href={href} prefetch={false} className={style + " hover:border-module-fitness"}>{content}</Link>
          ) : <article key={item.label} className={style}>{content}</article>;
        })}
      </BentoGrid>
      {!cards?.length && <p role="status" className="text-ink-secondary">No matching topics in this group.</p>}
    </section>
  );
}
