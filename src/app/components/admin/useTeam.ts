"use client";

import { useCallback, useEffect, useState } from "react";
import type { TeamMember, TeamSession } from "@/lib/content/team";
import { api } from "./api";
import { count, type Notify } from "./shared";

/** The team with everyone's devices, and logging devices out. */
export function useTeam(notify: Notify, sessionEnded: (status: number) => boolean) {
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const result = await api<{ team: TeamMember[] }>("/api/admin/team");
    if (result.ok) {
      setTeam(result.data.team);
      setError("");
    } else if (!sessionEnded(result.status)) setError(result.error);
  }, [sessionEnded]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const logOut = useCallback(
    async (target: { id: string } | { email: string }) => {
      const result = await api<{ count: number }>("/api/admin/sessions", "DELETE", target);
      if (result.ok) notify(`Logged out ${count(result.data.count, "device")}.`);
      else if (!sessionEnded(result.status)) notify(result.error, true);
      await load();
    },
    [load, notify, sessionEnded]
  );

  return { team, error, load, logOut };
}

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, "Edge"],
  [/OPR\//, "Opera"],
  [/SamsungBrowser\//, "Samsung Internet"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Mac OS X/, "Mac"],
  [/Linux/, "Linux"],
];

export function deviceOf({ userAgent }: TeamSession): { name: string; phone: boolean } {
  const find = (list: [RegExp, string][]) => list.find(([test]) => test.test(userAgent))?.[1];
  return {
    name: [find(BROWSERS), find(SYSTEMS)].filter(Boolean).join(" on ") || "Unknown device",
    phone: /iPhone|Android.+Mobile/.test(userAgent),
  };
}
