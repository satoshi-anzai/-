import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  async function login(formData: FormData) {
    "use server";
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      redirect(`/login?error=${encodeURIComponent(error.message)}`);
    }
    redirect("/");
  }

  return <LoginForm action={login} searchParams={searchParams} />;
}

async function LoginForm({
  action,
  searchParams,
}: {
  action: (fd: FormData) => Promise<void>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-8">
      <h1 className="mb-6 text-center text-2xl font-bold">ログイン</h1>
      <form action={action} className="space-y-4">
        <Input
          label="メールアドレス"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <Input
          label="パスワード"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full">
          ログイン
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        アカウントが無い場合は{" "}
        <Link href="/signup" className="text-brand underline">
          新規登録
        </Link>
      </p>
    </main>
  );
}
