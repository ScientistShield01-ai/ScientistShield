"use client";

import { RefreshCw } from "lucide-react";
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
      className="ss-btn-secondary px-3.5 py-1.5 text-xs disabled:opacity-60"
    >
      <RefreshCw
        aria-hidden="true"
        className={`h-3.5 w-3.5 ${isPending ? "animate-spin text-accent" : ""}`}
      />
      <span>{isPending ? "Refreshing..." : "Refresh Health"}</span>
    </button>
  );
}
