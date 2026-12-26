// The New Year 2027 look: when it is up, and which side of midnight we are on.
// It comes down by itself. To take it down early, move NEW_YEAR.ends back;
// to remove it, delete this file and src/components/new-year, then their uses.

/** Midnight and the look's own dates, in India time. */
export const NEW_YEAR = {
  starts: "2026-12-26T00:00:00+05:30",
  midnight: "2027-01-01T00:00:00+05:30",
  /** The look is gone from this moment: it stays up through 5 January. */
  ends: "2027-01-06T00:00:00+05:30",
} as const;

export type NewYearPhase = "countdown" | "arrived";

/** "countdown" up to midnight, "arrived" for the days after it, null when the look is down. */
export function newYearPhase(now: Date = new Date()): NewYearPhase | null {
  const time = now.getTime();
  if (time < Date.parse(NEW_YEAR.starts) || time >= Date.parse(NEW_YEAR.ends)) return null;
  return time < Date.parse(NEW_YEAR.midnight) ? "countdown" : "arrived";
}
