import type { Metadata } from "next";
import { BuildPackStudio } from "@/components/pack/BuildPackStudio";

export const metadata: Metadata = {
  title: "Build Your Poster Pack | GENZ POSTERS",
  description:
    "Curate your own pack of 5+ posters in A5, A4, or A3 on 300 GSM Matte Art Sheet. Mix published catalogue prints with your own custom photos.",
};

export default function BuildPackPage() {
  return <BuildPackStudio />;
}
