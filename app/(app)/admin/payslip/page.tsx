import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

type Profile = {
  id: string;
  email: string;
  name: string | null;
  base_salary: number;
};

type PayslipRow = {
  id: string;
  user_id: string;
  year_month: string;
  base_salary: number;
  commute_total: number;
  deduction: number;
  net_amount: number;
  status: "unpaid" | "paid";
  paid_at: string | null;
  profiles: { name: string | null; email: string } | null;
};

export default async function AdminPayslipPage() {
  const supabase = await createSupabaseServerClient();

  const { data: users } = await supabase
    .from("profiles")
    .select("id, email, name, base_salary")
    .order("created_at");

  const { data: list } = await supabase
    .from("payslips")
    .select(
      "id, user_id, year_month, base_salary, commute_total, deduction, net_amount, status, paid_at, profiles ( name, email )",
    )
    .order("year_month", { ascending: false })
    .limit(200);

  async function createPayslip(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const user_id = String(formData.get("user_id"));
    const year_month = String(formData.get("year_month"));
    const base_salary = Number(formData.get("base_salary") ?? 0);
    const deduction = Number(formData.get("deduction") ?? 0);
    if (!user_id || !/^\d{4}-\d{2}$/.test(year_month)) return;

    // 当月の交通費合計を計算: (打刻回数) × (有効経路の往復金額合計)
    const start = `${year_month}-01`;
    const ymDate = new Date(`${year_month}-01T00:00:00`);
    const endDate = new Date(ymDate.getFullYear(), ymDate.getMonth() + 1, 1);
    const end = endDate.toISOString().slice(0, 10);

    const { count } = await supabase
      .from("time_records")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user_id)
      .gte("date", start)
      .lt("date", end)
      .not("clock_in", "is", null);

    const { data: routes } = await supabase
      .from("commute_routes")
      .select("round_trip_fare, is_active")
      .eq("user_id", user_id)
      .eq("is_active", true);

    const fareSum = (routes ?? []).reduce(
      (s, r) => s + (r.round_trip_fare ?? 0),
      0,
    );
    const commute_total = (count ?? 0) * fareSum;
    const net_amount = base_salary + commute_total - deduction;

    await supabase.from("payslips").upsert(
      {
        user_id,
        year_month,
        base_salary,
        commute_total,
        deduction,
        net_amount,
        status: "unpaid",
      },
      { onConflict: "user_id,year_month" },
    );

    revalidatePath("/admin/payslip");
  }

  async function markPaid(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    await supabase
      .from("payslips")
      .update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("id", id);
    revalidatePath("/admin/payslip");
  }

  const profiles = (users ?? []) as Profile[];
  const payslips = (list ?? []) as unknown as PayslipRow[];

  const currentYm = new Date().toISOString().slice(0, 7);

  return (
    <>
      <PageHeader title="給与支払い管理" />

      <h2 className="mb-2 font-semibold">明細を発行</h2>
      <Card>
        <form action={createPayslip} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              対象ユーザー
            </span>
            <select
              name="user_id"
              required
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base"
            >
              {profiles.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name ?? u.email}（基本給 ¥{u.base_salary.toLocaleString()}）
                </option>
              ))}
            </select>
          </label>
          <Input
            label="対象月"
            name="year_month"
            type="month"
            defaultValue={currentYm}
            required
          />
          <Input
            label="基本給"
            name="base_salary"
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={profiles[0]?.base_salary ?? 0}
            required
          />
          <Input
            label="控除額"
            name="deduction"
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={0}
            required
          />
          <Button type="submit" className="w-full">
            発行（交通費は自動計算）
          </Button>
        </form>
      </Card>

      <h2 className="mt-6 mb-2 font-semibold">発行済み明細</h2>
      <ul className="space-y-2">
        {payslips.map((p) => (
          <li key={p.id}>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium">
                    {p.profiles?.name ?? p.profiles?.email ?? p.user_id}
                  </div>
                  <div className="text-sm text-slate-600">
                    {p.year_month} / ¥{p.net_amount.toLocaleString()}
                  </div>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="mt-1 text-xs text-slate-500">
                基本 ¥{p.base_salary.toLocaleString()} + 交通費 ¥
                {p.commute_total.toLocaleString()} − 控除 ¥
                {p.deduction.toLocaleString()}
              </div>
              {p.status === "unpaid" && (
                <form action={markPaid} className="mt-3">
                  <input type="hidden" name="id" value={p.id} />
                  <Button type="submit" className="w-full">
                    支払い済にする
                  </Button>
                </form>
              )}
            </Card>
          </li>
        ))}
        {payslips.length === 0 && (
          <li className="text-sm text-slate-500">明細はまだありません</li>
        )}
      </ul>
    </>
  );
}
