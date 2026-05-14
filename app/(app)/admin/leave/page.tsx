import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/PageHeader";
import { formatDate } from "@/lib/date";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  user_id: string;
  date: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  profiles: { name: string | null; email: string } | null;
};

export default async function AdminLeavePage() {
  const supabase = await createSupabaseServerClient();
  const { data: rows } = await supabase
    .from("leave_requests")
    .select("id, user_id, date, reason, status, profiles ( name, email )")
    .order("date", { ascending: false })
    .limit(100);

  async function decide(formData: FormData) {
    "use server";
    const supabase = await createSupabaseServerClient();
    const id = String(formData.get("id"));
    const status = String(formData.get("status"));
    if (status !== "approved" && status !== "rejected") return;
    await supabase.from("leave_requests").update({ status }).eq("id", id);
    revalidatePath("/admin/leave");
  }

  const list = (rows ?? []) as unknown as Row[];

  return (
    <>
      <PageHeader title="有給承認" />
      <ul className="space-y-2">
        {list.map((r) => (
          <li key={r.id}>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium">
                    {r.profiles?.name ?? r.profiles?.email ?? r.user_id}
                  </div>
                  <div className="text-sm text-slate-600">
                    {formatDate(r.date)}
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                {r.reason}
              </div>
              {r.status === "pending" && (
                <div className="mt-3 flex gap-2">
                  <form action={decide} className="flex-1">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="approved" />
                    <Button type="submit" className="w-full">
                      承認
                    </Button>
                  </form>
                  <form action={decide} className="flex-1">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="rejected" />
                    <Button type="submit" variant="danger" className="w-full">
                      却下
                    </Button>
                  </form>
                </div>
              )}
            </Card>
          </li>
        ))}
        {list.length === 0 && (
          <li className="text-sm text-slate-500">有給申請はありません</li>
        )}
      </ul>
    </>
  );
}
