import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";

async function RedirectIfSignedIn({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return <>{children}</>;
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo className="text-3xl" />
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-2xl shadow-black/30 sm:p-8">
          <Suspense fallback={<div className="h-64" />}>
            <RedirectIfSignedIn>{children}</RedirectIfSignedIn>
          </Suspense>
        </div>
      </div>
    </main>
  );
}
