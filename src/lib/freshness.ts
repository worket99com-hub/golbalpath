const DAY = 86_400_000;

function utcDay(d: Date): number {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Whole calendar days between an ISO date (YYYY-MM-DD) and `today` (local calendar day). */
export function daysSince(checkedOn: string, today: Date): number {
  const [y, m, d] = checkedOn.split('-').map(Number);
  return Math.round((utcDay(today) - Date.UTC(y, m - 1, d)) / DAY);
}

export function isStale(checkedOn: string, today: Date, maxDays = 90): boolean {
  return daysSince(checkedOn, today) > maxDays;
}
