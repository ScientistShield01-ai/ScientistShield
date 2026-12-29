import { ArrowLeft, Compass } from "lucide-react";
import Link from "next/link";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { GlassPanel } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-primary ss-mesh-backdrop">
      <PublicNavbar />
      <main
        id="main-content"
        className="mx-auto flex max-w-xl flex-1 items-center justify-center px-4 py-16"
      >
        <GlassPanel elevated className="w-full text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/35 bg-accent/12 text-accent">
            <Compass aria-hidden="true" className="h-6 w-6" />
          </div>
          <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-accent">
            HTTP 404 • Route Not Found
          </p>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-ink-primary">
            This page does not exist in Scientist Shield
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
            Return to the Landing Page or open your authenticated Workspace Dashboard to explore
            Fitness, Programming, Artificial Intelligence, and Robotics.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className="ss-btn-primary px-5 py-2.5 text-xs">
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
            <Link href="/dashboard" className="ss-btn-secondary px-5 py-2.5 text-xs">
              <span>Open Dashboard</span>
            </Link>
          </div>
        </GlassPanel>
      </main>
      <PublicFooter />
    </div>
  );
}
