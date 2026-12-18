"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function RefreshStatusButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => {
        startTransition(() => {
          router.refresh();
        });
      }}
      disabled={isPending}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span
        className={`inline-block h-2 w-2 rounded-full bg-sky-400 ${
          isPending ? "animate-ping" : ""
        }`}
      />
      {isPending ? "Refreshing..." : "Refresh Health"}
    </button>
  );
}
