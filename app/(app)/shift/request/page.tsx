import Link from "next/link";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/PageHeader";
import { formatDate } from "@/lib/date";
import type { ShiftRequest, ShiftStatus } from "@/lib/supabase/types";
import { NewShiftDialog } from "./NewShiftDialog";

export const dynamic = "force-dynamic";

type TabKey = "all" | "pending" | "approved" | "cancel_pending" | "done";

const TABS: { key: TabKey; label: string; match: (s: ShiftStatus) => boolean }[] =
  [
    { key: "all", label: "すべて", match: () => true },
    { key: "pending", label: "申請中", match: (s) => s === "pending" },
    { key: "approved", label: "承認", match: (s) => s === "approved" },
    {
      key: "cancel_pending",
      label: "取消申請中",
      match: (s) => s === "cancel_pending",
    },
    {
      key: "done",
      label: "完了",
      match: (s) => s === "rejected" || s === "cancelled",
    },
  ];

export default async function ShiftRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: TabKey }>;
}) {
  const { tab } = await searchParams;
  const active: TabKey = TABS.some((t) => t.key === tab) ? (tab as TabKey) : "all";

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: rawRequests } = await supabase
    .from("shift_requests")
    .select("*")
    .eq("user_id", user.id)
    .order("date", { ascending: false })
    .limit(100);

  const requests = (rawRequests ?? []) as ShiftRequest[];

  const counts: Record<TabKey, number> = {
    all: requests.length,
    pending: 0,
    approved: 0,
    cancel_pending: 0,
    done: 0,
  };
  for (const r of requests) {
    if (r.status === "pending") counts.pending++;
    else if (r.status === "approved") counts.approved++;
    else if (r.status === "cancel_pending") counts.cancel_pending++;
    else counts.done++;
  }

  const matcher =
    TABS.find((t) => t.key === active)?.match ?? (() => true);
  const filtered = requests.filter((r) => matcher(r.status));

  async function submit(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "未ログイン" };
    const date = String(formData.get("date"));
    const start_time = String(formData.get("start_time"));
    const end_time = String(formData.get("end_time"));
    if (!date || !start_time || !end_time)
      return { ok: false, error: "入力に不備があります" };
    const { error } = await supabase.from("shift_requests").insert({
      user_id: user.id,
      date,
      start_time,
      end_time,
    });
    if (error) return { ok: false, error: error.message };
    revalidatePath("/shift/request");
    return { ok: true };
  }

  async function deletePending(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    await supabase
      .from("shift_requests")
      .delete()
      .eq("id", id)
      .eq("status", "pending");
    revalidatePath("/shift/request");
  }

  async function requestCancel(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    await supabase
      .from("shift_requests")
      .update({ status: "cancel_pending" })
      .eq("id", id)
      .eq("status", "approved");
    revalidatePath("/shift/request");
  }

  async function withdrawCancel(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    await supabase
      .from("shift_requests")
      .update({ status: "approved" })
      .eq("id", id)
      .eq("status", "cancel_pending");
    revalidatePath("/shift/request");
  }

  return (
    <>
      <PageHeader title="シフト申請" />

      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-600">
          申請履歴 <span className="font-medium">{requests.length}</span> 件
        </p>
        <NewShiftDialog submit={submit} />
      </div>

      <nav className="-mx-1 mb-4 overflow-x-auto">
        <ul className="flex gap-1 px-1 text-sm">
          {TABS.map((t) => {
            const isActive = t.key === active;
            return (
              <li key={t.key}>
                <Link
                  href={t.key === "all" ? "/shift/request" : `/shift/request?tab=${t.key}`}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1.5 ${
                    isActive
                      ? "border-brand bg-brand text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 text-xs ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {counts[t.key]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <ul className="space-y-2">
        {filtered.map((r) => (
          <li key={r.id}>
            <Card className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-medium">{formatDate(r.date)}</div>
                <div className="text-sm text-slate-600 tabular-nums">
                  {r.start_time.slice(0, 5)} – {r.end_time.slice(0, 5)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={r.status} />
                {r.status === "pending" && (
                  <form action={deletePending}>
                    <input type="hidden" name="id" value={r.id} />
                    <Button type="submit" variant="ghost">
                      取消
                    </Button>
                  </form>
                )}
                {r.status === "approved" && (
                  <form action={requestCancel}>
                    <input type="hidden" name="id" value={r.id} />
                    <Button type="submit" variant="secondary">
                      取消申請
                    </Button>
                  </form>
                )}
                {r.status === "cancel_pending" && (
                  <form action={withdrawCancel}>
                    <input type="hidden" name="id" value={r.id} />
                    <Button type="submit" variant="ghost">
                      申請を取消
                    </Button>
                  </form>
                )}
              </div>
            </Card>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            該当する申請はありません
          </li>
        )}
      </ul>
    </>
  );
}
