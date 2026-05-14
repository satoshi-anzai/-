import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/PageHeader";
import { formatDate } from "@/lib/date";
import type { LeaveRequest } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export default async function LeavePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: requests } = await supabase
    .from("leave_requests")
    .select("*")
    .eq("user_id", user.id)
    .order("date", { ascending: false })
    .limit(50);

  async function submit(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const date = String(formData.get("date"));
    const reason = String(formData.get("reason") ?? "");
    if (!date || !reason) return;
    await supabase.from("leave_requests").insert({
      user_id: user.id,
      date,
      reason,
    });
    revalidatePath("/leave");
  }

  async function cancel(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    await supabase
      .from("leave_requests")
      .delete()
      .eq("id", id)
      .eq("status", "pending");
    revalidatePath("/leave");
  }

  return (
    <>
      <PageHeader title="有給申請" />

      <Card>
        <form action={submit} className="space-y-3">
          <Input label="取得希望日" name="date" type="date" required />
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              理由
            </span>
            <textarea
              name="reason"
              required
              rows={3}
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base shadow-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </label>
          <Button type="submit" className="w-full">
            申請する
          </Button>
        </form>
      </Card>

      <h2 className="mt-6 mb-2 font-semibold">申請履歴</h2>
      <ul className="space-y-2">
        {(requests ?? []).map((r: LeaveRequest) => (
          <li key={r.id}>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-medium">{formatDate(r.date)}</div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  {r.status === "pending" && (
                    <form action={cancel}>
                      <input type="hidden" name="id" value={r.id} />
                      <Button type="submit" variant="ghost">
                        取消
                      </Button>
                    </form>
                  )}
                </div>
              </div>
              <div className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                {r.reason}
              </div>
            </Card>
          </li>
        ))}
        {(requests ?? []).length === 0 && (
          <li className="text-sm text-slate-500">申請履歴がありません</li>
        )}
      </ul>
    </>
  );
}
