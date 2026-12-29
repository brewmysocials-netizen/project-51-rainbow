import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Page not found | 51 Rainbow dashboard" };

/** Gives unknown /admin/... addresses the dashboard's own 404 page. */
export default function Missing() {
  notFound();
}
