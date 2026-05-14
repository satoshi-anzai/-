import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/PageHeader";
import { formatDate } from "@/lib/date";
import type { ShiftStatus } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  user_id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: ShiftStatus;
  profiles: { name: string | null; email: string } | null;
};

export default async function AdminShiftPage() {
  const supabase = await createSupabaseServerClient();
  const { data: rows } = await supabase
    .from("shift_requests")
    .select(
      "id, user_id, date, start_time, end_time, status, profiles ( name, email )",
    )
    .order("date", { ascending: false })
    .limit(200);

  async function decide(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    const action = String(formData.get("action"));

    let nextStatus: ShiftStatus | null = null;
    let onlyIfStatus: ShiftStatus | null = null;
    switch (action) {
      case "approve":
        nextStatus = "approved";
        onlyIfStatus = "pending";
        break;
      case "reject":
        nextStatus = "rejected";
        onlyIfStatus = "pending";
        break;
      case "approve_cancel":
        nextStatus = "cancelled";
        onlyIfStatus = "cancel_pending";
        break;
      case "reject_cancel":
        nextStatus = "approved";
        onlyIfStatus = "cancel_pending";
        break;
      default:
        return;
    }
    await supabase
      .from("shift_requests")
      .update({ status: nextStatus })
      .eq("id", id)
      .eq("status", onlyIfStatus);
    revalidatePath("/admin/shift");
  }

  const list = (rows ?? []) as unknown as Row[];
  const pending = list.filter((r) => r.status === "pending");
  const cancelPending = list.filter((r) => r.status === "cancel_pending");
  const others = list.filter(
    (r) => r.status !== "pending" && r.status !== "cancel_pending",
  );

  return (
    <>
      <PageHeader title="シフト承認" />

      <Section
        title="承認待ち"
        empty="承認待ちのシフト申請はありません"
        items={pending}
        renderActions={(r) => (
          <>
            <ActionForm action={decide} id={r.id} act="approve" label="承認" />
            <ActionForm
              action={decide}
              id={r.id}
              act="reject"
              label="却下"
              variant="danger"
            />
          </>
        )}
      />

      <Section
        title="取消申請"
        empty="取消申請はありません"
        items={cancelPending}
        renderActions={(r) => (
          <>
            <ActionForm
              action={decide}
              id={r.id}
              act="approve_cancel"
              label="取消を承認"
            />
            <ActionForm
              action={decide}
              id={r.id}
              act="reject_cancel"
              label="取消を却下"
              variant="secondary"
            />
          </>
        )}
        accent="orange"
      />

      <Section
        title="履歴"
        empty="履歴はありません"
        items={others}
        renderActions={() => null}
      />
    </>
  );
}

function Section({
  title,
  empty,
  items,
  renderActions,
  accent,
}: {
  title: string;
  empty: string;
  items: Row[];
  renderActions: (r: Row) => React.ReactNode;
  accent?: "orange";
}) {
  const headingColor = accent === "orange" ? "text-orange-700" : "text-slate-800";
  return (
    <section className="mt-6 first:mt-0">
      <h2 className={`mb-2 flex items-baseline gap-2 font-semibold ${headingColor}`}>
        {title}
        <span className="text-sm font-normal text-slate-500">
          {items.length} 件
        </span>
      </h2>
      <ul className="space-y-2">
        {items.map((r) => (
          <li key={r.id}>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium">
                    {r.profiles?.name ?? r.profiles?.email ?? r.user_id}
                  </div>
                  <div className="text-sm text-slate-600 tabular-nums">
                    {formatDate(r.date)} {r.start_time.slice(0, 5)} –{" "}
                    {r.end_time.slice(0, 5)}
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>
              {renderActions(r) && (
                <div className="mt-3 flex gap-2">{renderActions(r)}</div>
              )}
            </Card>
          </li>
        ))}
        {items.length === 0 && (
          <li className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center text-sm text-slate-500">
            {empty}
          </li>
        )}
      </ul>
    </section>
  );
}

function ActionForm({
  action,
  id,
  act,
  label,
  variant = "primary",
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  act: string;
  label: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  return (
    <form action={action} className="flex-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={act} />
      <Button type="submit" variant={variant} className="w-full">
        {label}
      </Button>
    </form>
  );
}
