import type { Metadata } from "next";
import { Deck } from "@/deck";

export const metadata: Metadata = {
  title: "Charter | Slide deck",
  description:
    "Managers rent your liquidity. You are owed what passive would have earned, plus rent.",
};

export default function Page() {
  return <Deck />;
}
