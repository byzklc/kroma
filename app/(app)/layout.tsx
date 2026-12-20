import { Suspense } from "react";
import { AppNav } from "@/components/app-nav";
import { requireUser } from "@/lib/auth";

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <AppNav user={{ name: user.name, username: user.username, avatarUrl: user.avatarUrl }} />
      <main className="min-h-screen px-4 pb-24 pt-6 md:ml-64 md:px-10 md:pb-10 md:pt-10">{children}</main>
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
