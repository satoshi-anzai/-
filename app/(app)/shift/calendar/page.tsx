import Link from "next/link";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  startOfMonth,
  subMonths,
} from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/PageHeader";
import type { ShiftRequest } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

const WEEK_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

export default async function ShiftCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ ym?: string }>;
}) {
  const { ym } = await searchParams;
  const base = ym ? new Date(`${ym}-01T00:00:00`) : new Date();
  const monthStart = startOfMonth(base);
  const monthEnd = endOfMonth(base);
  const startStr = format(monthStart, "yyyy-MM-dd");
  const endStr = format(addMonths(monthStart, 1), "yyyy-MM-dd");
  const ymStr = format(monthStart, "yyyy-MM");

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: shifts } = await supabase
    .from("shift_requests")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "approved")
    .gte("date", startStr)
    .lt("date", endStr);

  const shiftMap = new Map<string, ShiftRequest>();
  (shifts ?? []).forEach((s) => shiftMap.set(s.date, s));

  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const leadingBlank = getDay(monthStart);

  const prev = format(subMonths(monthStart, 1), "yyyy-MM");
  const next = format(addMonths(monthStart, 1), "yyyy-MM");

  return (
    <>
      <PageHeader title="シフトカレンダー" />

      <div className="mb-3 flex items-center justify-between">
        <Link
          href={`/shift/calendar?ym=${prev}`}
          className="rounded-md border border-slate-300 px-3 py-1 text-sm"
        >
          ← {prev}
        </Link>
        <div className="font-semibold">{ymStr}</div>
        <Link
          href={`/shift/calendar?ym=${next}`}
          className="rounded-md border border-slate-300 px-3 py-1 text-sm"
        >
          {next} →
        </Link>
      </div>

      <Card className="overflow-x-auto p-2">
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {WEEK_LABELS.map((w) => (
            <div key={w} className="py-1 font-medium text-slate-500">
              {w}
            </div>
          ))}
          {Array.from({ length: leadingBlank }).map((_, i) => (
            <div key={`b${i}`} />
          ))}
          {days.map((d) => {
            const key = format(d, "yyyy-MM-dd");
            const s = shiftMap.get(key);
            return (
              <div
                key={key}
                className={`min-h-16 rounded-md border p-1 text-left ${
                  s
                    ? "border-brand bg-brand/5"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="text-[10px] text-slate-500">
                  {format(d, "d")}
                </div>
                {s && (
                  <div className="mt-1 text-[11px] font-medium leading-tight">
                    {s.start_time.slice(0, 5)}
                    <br />
                    {s.end_time.slice(0, 5)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
