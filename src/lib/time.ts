export function hoursAgoDate(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

export function currentTimestampMs(): number {
  return Date.now();
}
