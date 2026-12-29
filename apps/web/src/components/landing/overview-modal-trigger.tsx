"use client";

import { Activity, ArrowRight, Bot, Code2, Cpu, Dumbbell, Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ModalDialog } from "@/components/ui/primitives";

export function OverviewModalTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        data-testid="watch-overview-btn"
        onClick={() => setOpen(true)}
        className="ss-btn-secondary px-5 py-3 text-sm"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent/15 text-accent">
          <Play aria-hidden="true" className="h-3 w-3 fill-current" />
        </span>
        <span>Platform Overview</span>
      </button>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Scientist Shield — Platform Overview"
        description="Explore our schema-isolated Modular Monolith domains and live interactive workspaces."
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-3 text-xs">
          {[
            {
              icon: <Dumbbell className="h-4 w-4 text-emerald-500" />,
              title: "1. Fitness Studio — Yoga & Calisthenics",
              desc: "Hierarchical Hatha Asana stages, Pranayama, Bandha, Mudra, Meditation & Calisthenics with a bilingual (Hindi/English) Kindle + Speechify audio reader and 3-mode anatomy/chakra map.",
              href: "/fitness",
              cta: "Launch Public Studio",
            },
            {
              icon: <Code2 className="h-4 w-4 text-violet-500" />,
              title: "2. Programming & Engineering Tracks",
              desc: "Structured DSA, algorithm complexity guides, and annotated polyglot code study blocks.",
              href: "/dashboard/programming",
              cta: "Open Programming",
            },
            {
              icon: <Cpu className="h-4 w-4 text-cyan-400" />,
              title: "3. Artificial Intelligence & Grounded RAG",
              desc: "MinIO document ingestion, 1536-dim pgvector semantic similarity search, and grounded multi-turn chat via our private FastAPI proxy.",
              href: "/dashboard/ai",
              cta: "Open AI Workspace",
            },
            {
              icon: <Bot className="h-4 w-4 text-amber-500" />,
              title: "4. Robotics & Control Systems",
              desc: "Interactive 2-DOF forward kinematics simulation, PID control study, and hardware profile architecture.",
              href: "/dashboard/robotics",
              cta: "Open Robotics",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-muted/60 p-3.5 sm:flex-row sm:items-center dark:bg-[#071426]/85"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface">
                  {item.icon}
                </span>
                <div>
                  <h3 className="font-bold text-ink-primary">{item.title}</h3>
                  <p className="mt-0.5 leading-relaxed text-ink-muted">{item.desc}</p>
                </div>
              </div>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-strong px-3 py-1.5 font-semibold text-ink-primary transition hover:border-accent hover:text-accent"
              >
                <span>{item.cta}</span>
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <Link
            href="/status"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-accent"
          >
            <Activity aria-hidden="true" className="h-3.5 w-3.5 text-emerald-500" />
            <span>View Live System Health Telemetry</span>
          </Link>
          <Link
            href="/register"
            onClick={() => setOpen(false)}
            className="ss-btn-primary px-4 py-2 text-xs"
          >
            <span>Get Started Free</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      </ModalDialog>
    </>
  );
}
