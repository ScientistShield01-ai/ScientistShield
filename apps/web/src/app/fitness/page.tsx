import type { Metadata } from "next";
import { PublicFitnessShowcase } from "@/components/fitness/public-fitness-showcase";
import { fetchPublicFitnessShowcase } from "@/lib/fitness-api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Fitness Studio — Yoga & Calisthenics | ScientistShield",
  description:
    "Glo-inspired hierarchical Yoga (Asana, Pranayama, Bandha, Mudra & Meditation) and independent Calisthenics skill progressions with a bilingual Kindle + Speechify reader and 3-mode anatomy/chakra visualizer.",
};

export default async function PublicFitnessLandingPage() {
  const showcase = await fetchPublicFitnessShowcase();
  return <PublicFitnessShowcase showcase={showcase} />;
}
