import type { Metadata } from "next";
import { InvestorsPage } from "@/app/components";

export const metadata: Metadata = {
  title: "Investors | 51 Rainbow Ice Cream",
  description:
    "Information for people interested in investing in 51 Rainbow Ice Cream.",
};

export default function Page() {
  return <InvestorsPage />;
}
