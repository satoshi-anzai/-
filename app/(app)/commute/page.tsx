import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/PageHeader";
import { thisMonth } from "@/lib/date";
import type { CommuteRoute } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export default async function CommutePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: routes } = await supabase
    .from("commute_routes")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const active = (routes ?? []).filter((r) => r.is_active);
  const activeFareSum = active.reduce((s, r) => s + r.round_trip_fare, 0);

  const { start, end, ym } = thisMonth();
  const { count: monthAttend } = await supabase
    .from("time_records")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("date", start)
    .lt("date", end)
    .not("clock_in", "is", null);

  const monthTotal = (monthAttend ?? 0) * activeFareSum;

  async function addRoute(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const name = String(formData.get("name") ?? "");
    const fare = Number(formData.get("round_trip_fare") ?? 0);
    if (!name || !Number.isFinite(fare) || fare < 0) return;
    await supabase.from("commute_routes").insert({
      user_id: user.id,
      name,
      round_trip_fare: fare,
    });
    revalidatePath("/commute");
  }

  async function toggleRoute(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    const next = formData.get("active") === "1";
    await supabase
      .from("commute_routes")
      .update({ is_active: next })
      .eq("id", id);
    revalidatePath("/commute");
  }

  async function deleteRoute(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    await supabase.from("commute_routes").delete().eq("id", id);
    revalidatePath("/commute");
  }

  return (
    <>
      <PageHeader title="交通費" />

      <Card>
        <div className="text-sm text-slate-500">{ym} の累計交通費</div>
        <div className="mt-1 text-3xl font-semibold">
          ¥{monthTotal.toLocaleString()}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          {monthAttend ?? 0} 日 × ¥{activeFareSum.toLocaleString()}（有効経路合計）
        </div>
      </Card>

      <h2 className="mt-6 mb-2 font-semibold">経路を追加</h2>
      <Card>
        <form action={addRoute} className="space-y-3">
          <Input label="経路名" name="name" placeholder="例: 自宅⇄会社" required />
          <Input
            label="往復金額（円）"
            name="round_trip_fare"
            type="number"
            inputMode="numeric"
            min={0}
            required
          />
          <Button type="submit" className="w-full">
            登録
          </Button>
        </form>
      </Card>

      <h2 className="mt-6 mb-2 font-semibold">登録済み経路</h2>
      <ul className="space-y-2">
        {(routes ?? []).map((r: CommuteRoute) => (
          <li key={r.id}>
            <Card className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-medium">{r.name}</div>
                <div className="text-sm text-slate-600">
                  ¥{r.round_trip_fare.toLocaleString()} / 日
                </div>
              </div>
              <div className="flex gap-2">
                <form action={toggleRoute}>
                  <input type="hidden" name="id" value={r.id} />
                  <input
                    type="hidden"
                    name="active"
                    value={r.is_active ? "0" : "1"}
                  />
                  <Button type="submit" variant="secondary">
                    {r.is_active ? "停止" : "有効化"}
                  </Button>
                </form>
                <form action={deleteRoute}>
                  <input type="hidden" name="id" value={r.id} />
                  <Button type="submit" variant="danger">
                    削除
                  </Button>
                </form>
              </div>
            </Card>
          </li>
        ))}
        {(routes ?? []).length === 0 && (
          <li className="text-sm text-slate-500">経路が登録されていません</li>
        )}
      </ul>
    </>
  );
}
