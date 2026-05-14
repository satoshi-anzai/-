import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, name")
    .eq("id", user.id)
    .single();

  return (
    <main className="mx-auto w-full max-w-screen-md px-4 py-8">
      <h1 className="text-2xl font-bold">勤怠管理システム</h1>
      <p className="mt-2 text-slate-600">
        ようこそ、{profile?.name ?? user.email} さん
      </p>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">ユーザー機能</h2>
        <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <NavCard href="/clock" title="打刻" />
          <NavCard href="/commute" title="交通費" />
          <NavCard href="/shift/request" title="シフト申請" />
          <NavCard href="/shift/calendar" title="シフトカレンダー" />
          <NavCard href="/leave" title="有給申請" />
          <NavCard href="/payslip" title="給料明細" />
        </ul>
      </section>

      {profile?.role === "admin" && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">管理者機能</h2>
          <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <NavCard href="/admin/shift" title="シフト承認" />
            <NavCard href="/admin/leave" title="有給承認" />
            <NavCard href="/admin/payslip" title="給与支払い管理" />
          </ul>
        </section>
      )}

      <form action="/auth/signout" method="post" className="mt-8">
        <button
          type="submit"
          className="text-sm text-slate-500 underline hover:text-slate-700"
        >
          ログアウト
        </button>
      </form>
    </main>
  );
}

function NavCard({ href, title }: { href: string; title: string }) {
  return (
    <li>
      <Link
        href={href}
        className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:bg-slate-50"
      >
        {title}
      </Link>
    </li>
  );
}
