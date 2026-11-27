export function formatEventDate(dateStr: string): string {
  if (!dateStr) return 'TBD';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatTime12h(timeStr: string): string {
  if (!timeStr) return '';
  const [hourStr, minStr] = timeStr.split(':');
  const hour = Number(hourStr);
  const min = Number(minStr);
  if (Number.isNaN(hour) || Number.isNaN(min)) return timeStr;
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(min).padStart(2, '0')} ${period}`;
}

export function formatDeadline(deadlineStr: string): string {
  if (!deadlineStr) return 'TBD';
  const parsed = new Date(deadlineStr);
  if (Number.isNaN(parsed.getTime())) return deadlineStr;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: deadlineStr.includes('T') ? 'numeric' : undefined,
    minute: deadlineStr.includes('T') ? '2-digit' : undefined,
  }).format(parsed);
}

export function isDeadlinePassed(deadlineStr: string): boolean {
  if (!deadlineStr) return false;
  // If date-only YYYY-MM-DD, treat end of that day (23:59:59) as cutoff
  const normalized = deadlineStr.includes('T') ? deadlineStr : `${deadlineStr}T23:59:59`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return false;
  return Date.now() > parsed.getTime();
}

export function isEventDatePast(eventDateStr: string): boolean {
  if (!eventDateStr) return false;
  const parsed = new Date(`${eventDateStr}T23:59:59`);
  if (Number.isNaN(parsed.getTime())) return false;
  return Date.now() > parsed.getTime();
}

export function formatFirestoreTimestamp(ts: unknown): string {
  if (!ts) return '—';
  if (typeof ts === 'string') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? ts : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return '—';
}
