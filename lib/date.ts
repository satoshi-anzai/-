import { format } from "date-fns";

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function thisMonth(): { start: string; end: string; ym: string } {
  const now = new Date();
  const ym = format(now, "yyyy-MM");
  const start = `${ym}-01`;
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const end = format(next, "yyyy-MM-dd");
  return { start, end, ym };
}

export function formatTime(iso: string | null): string {
  if (!iso) return "—";
  return format(new Date(iso), "HH:mm");
}

export function formatDate(d: string): string {
  return format(new Date(d), "M月d日");
}
