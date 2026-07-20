"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, loading } = useAuth();
  const isLoginPage = pathname === "/login";

  useEffect(() => {
    if (!loading && !session && !isLoginPage) {
      router.replace("/login");
    }
  }, [isLoginPage, loading, router, session]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (loading || !session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="rounded-lg bg-white px-6 py-4 text-sm font-medium text-slate-600 shadow-sm">
          Verification de la session...
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar />

      <main className="flex-1">
        <Topbar />
        {children}
      </main>
    </div>
  );
}
