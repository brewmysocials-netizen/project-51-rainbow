/** Shared by the dashboard and the API. */

export interface TeamSession {
  id: string;
  /** The device asking. */
  current: boolean;
  createdAt: number;
  lastSeenAt: number;
  userAgent: string;
  place: string;
}

export interface TeamMember {
  email: string;
  name: string;
  createdAt: number;
  /** Set while they still have a temporary password: when it stops working. */
  temporaryUntil: number | null;
  sessions: TeamSession[];
}
