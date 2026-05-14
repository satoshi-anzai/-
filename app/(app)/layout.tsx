export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-screen-md px-4 py-6 sm:py-8">
      {children}
    </main>
  );
}
