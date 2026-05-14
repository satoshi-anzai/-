import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  async function signup(formData: FormData) {
    "use server";
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) {
      redirect(`/signup?error=${encodeURIComponent(error.message)}`);
    }
    redirect(
      `/login?message=${encodeURIComponent("登録メールを確認してログインしてください")}`,
    );
  }

  return <SignupForm action={signup} searchParams={searchParams} />;
}

async function SignupForm({
  action,
  searchParams,
}: {
  action: (fd: FormData) => Promise<void>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-8">
      <h1 className="mb-6 text-center text-2xl font-bold">新規登録</h1>
      <form action={action} className="space-y-4">
        <Input label="名前" name="name" type="text" required />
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
          autoComplete="new-password"
          minLength={6}
          required
          hint="6 文字以上"
        />
        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full">
          登録
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        既にアカウントがある場合は{" "}
        <Link href="/login" className="text-brand underline">
          ログイン
        </Link>
      </p>
    </main>
  );
}
