const pad2 = (n: number): string => String(n).padStart(2, '0');

export function getOffsetDate(offsetDays = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d;
}

export function getOffsetDateISO(offsetDays = 0): string {
  const d = getOffsetDate(offsetDays);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getOffsetDateTimeISO(offsetDays = 0, hour = 10, minute = 0): string {
  const d = getOffsetDate(offsetDays);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(dateStr);
}

export function formatShortDate(offsetDays = 0): string {
  return getOffsetDate(offsetDays).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthDay(dateOrOffset: string | number = 0): string {
  const d =
    typeof dateOrOffset === 'number'
      ? getOffsetDate(dateOrOffset)
      : parseLocalDate(dateOrOffset);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatWeekdayShort(dateOrOffset: string | number = 0): string {
  const d =
    typeof dateOrOffset === 'number'
      ? getOffsetDate(dateOrOffset)
      : parseLocalDate(dateOrOffset);
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

export function getOffsetMonthDate(offsetMonths = 0): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
}

export function getMonthYearLabel(offsetMonths = 0): string {
  return getOffsetMonthDate(offsetMonths).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function getShortMonthYearLabel(offsetMonths = 0): string {
  return getOffsetMonthDate(offsetMonths).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function getMonthName(offsetMonths = 0): string {
  return getOffsetMonthDate(offsetMonths).toLocaleDateString('en-US', {
    month: 'long',
  });
}

export function getShortMonthName(offsetMonths = 0): string {
  return getOffsetMonthDate(offsetMonths).toLocaleDateString('en-US', {
    month: 'short',
  });
}

export function getRollingMonths(count = 6): string[] {
  const months: string[] = [];
  for (let i = -(count - 1); i <= 0; i++) {
    months.push(getShortMonthName(i));
  }
  return months;
}

export function formatRelativeNotificationTime(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;

  const todayISO = getOffsetDateISO(0);
  const yesterdayISO = getOffsetDateISO(-1);
  const itemISO = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (itemISO === todayISO) return `Today, ${timeStr}`;
  if (itemISO === yesterdayISO) return `Yesterday, ${timeStr}`;
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${timeStr}`;
}
