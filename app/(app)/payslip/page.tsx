import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/PageHeader";
import { PayslipView } from "./PayslipView";
import { YearMonthPicker } from "./YearMonthPicker";
import type { Payslip } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export default async function PayslipPage({
  searchParams,
}: {
  searchParams: Promise<{ ym?: string }>;
}) {
  const { ym } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: list } = await supabase
    .from("payslips")
    .select("*")
    .eq("user_id", user.id)
    .order("year_month", { ascending: false });

  const payslips = (list ?? []) as Payslip[];
  const selected =
    payslips.find((p) => p.year_month === ym) ?? payslips[0] ?? null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email")
    .eq("id", user.id)
    .single();

  return (
    <>
      <PageHeader title="給料明細" />

      {payslips.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600">
            まだ給与明細が発行されていません。管理者の発行をお待ちください。
          </p>
        </Card>
      ) : (
        <>
          <Card>
            <YearMonthPicker
              options={payslips.map((p) => p.year_month)}
              value={selected!.year_month}
            />
          </Card>

          {selected && (
            <div className="mt-4">
              <PayslipView
                payslip={selected}
                userName={profile?.name ?? profile?.email ?? "—"}
              />
              <div className="mt-2 flex items-center gap-2 text-sm">
                <span className="text-slate-500">ステータス:</span>
                <StatusBadge status={selected.status} />
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
