import Link from "next/link";

export function PageHeader({ title }: { title: string }) {
  return (
    <header className="mb-6 flex items-center justify-between">
      <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
      <Link
        href="/"
        className="text-sm text-slate-500 underline hover:text-slate-700"
      >
        ホームへ
      </Link>
    </header>
  );
}
