"use client";

import type { TeamSession } from "@/lib/content/team";
import { Icon } from "./icons";
import { ago } from "./shared";
import { deviceOf } from "./useTeam";
import styles from "./Admin.module.css";

export default function DeviceList({
  sessions,
  onLogOut,
}: {
  sessions: TeamSession[];
  onLogOut: (session: TeamSession) => void;
}) {
  if (sessions.length === 0) return <p className={styles.muted}>Not logged in anywhere.</p>;
  return (
    <ul className={styles.devices}>
      {sessions.map((session) => {
        const device = deviceOf(session);
        return (
          <li key={session.id}>
            <Icon name={device.phone ? "phone" : "computer"} />
            <span>
              <strong>{device.name}</strong>
              <span>
                {session.current ? "This device" : `Last used ${ago(session.lastSeenAt) || "earlier"}`}
                {session.place ? `, ${session.place}` : ""}
              </span>
            </span>
            {session.current ? null : (
              <button
                type="button"
                className={styles.button}
                aria-label={`Log out ${device.name}`}
                onClick={() => onLogOut(session)}
              >
                Log out
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
