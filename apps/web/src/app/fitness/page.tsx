import type { Metadata } from "next";
import { PublicFitnessShowcase } from "@/components/fitness/public-fitness-showcase";
import { fetchPublicFitnessShowcase } from "@/lib/fitness-api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Fitness Studio — Yoga, Calisthenics & Meditation | ScientistShield",
  description:
    "Glo-inspired Hatha Yoga, Calisthenics & Meditation progressions with a bilingual (Hindi/English) Kindle + Speechify audio-highlighting reader and 2D/3D anatomy visualizer.",
};

export default async function PublicFitnessLandingPage() {
  const showcase = await fetchPublicFitnessShowcase();
  return <PublicFitnessShowcase showcase={showcase} />;
}
