import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/PageHeader";
import { formatTime, thisMonth, todayISO } from "@/lib/date";
import type { TimeRecord } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export default async function ClockPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const date = todayISO();
  const { data: today } = await supabase
    .from("time_records")
    .select("*")
    .eq("user_id", user.id)
    .eq("date", date)
    .maybeSingle<TimeRecord>();

  const { start, end } = thisMonth();
  const { count: monthCount } = await supabase
    .from("time_records")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("date", start)
    .lt("date", end)
    .not("clock_in", "is", null);

  async function clockIn() {
    "use server";
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const date = todayISO();
    await supabase.from("time_records").upsert(
      {
        user_id: user.id,
        date,
        clock_in: new Date().toISOString(),
      },
      { onConflict: "user_id,date", ignoreDuplicates: false },
    );
    revalidatePath("/clock");
  }

  async function clockOut() {
    "use server";
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const date = todayISO();
    await supabase
      .from("time_records")
      .update({ clock_out: new Date().toISOString() })
      .eq("user_id", user.id)
      .eq("date", date);
    revalidatePath("/clock");
  }

  return (
    <>
      <PageHeader title="打刻" />
      <Card>
        <div className="text-sm text-slate-500">本日 {date}</div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-center">
          <div>
            <div className="text-xs text-slate-500">出勤</div>
            <div className="text-2xl font-semibold">
              {formatTime(today?.clock_in ?? null)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">退勤</div>
            <div className="text-2xl font-semibold">
              {formatTime(today?.clock_out ?? null)}
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <form action={clockIn}>
            <Button
              type="submit"
              className="w-full"
              disabled={Boolean(today?.clock_in)}
            >
              出勤
            </Button>
          </form>
          <form action={clockOut}>
            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              disabled={!today?.clock_in || Boolean(today?.clock_out)}
            >
              退勤
            </Button>
          </form>
        </div>
      </Card>

      <Card className="mt-4">
        <div className="text-sm text-slate-500">今月の出勤日数</div>
        <div className="mt-1 text-3xl font-semibold">{monthCount ?? 0} 日</div>
      </Card>
    </>
  );
}
