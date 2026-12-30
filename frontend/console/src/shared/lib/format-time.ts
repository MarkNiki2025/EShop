const timeFormat = new Intl.DateTimeFormat("uk", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  fractionalSecondDigits: 3,
});

export function formatTime(isoDate: string): string {
  return timeFormat.format(new Date(isoDate));
}

const clockFormat = new Intl.DateTimeFormat("uk", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export function formatClock(timestamp: number): string {
  return clockFormat.format(timestamp);
}
