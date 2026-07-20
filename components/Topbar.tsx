"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import NotificationsBell from "@/components/NotificationsBell";

export default function Topbar() {
  const router = useRouter();
  const { logout, session } = useAuth();
  const initials = session?.user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <header className="bg-white border-b px-8 py-4 flex items-center justify-between">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {session?.clinic.name ?? "Assisto Solution"}
        </h2>
        <p className="text-sm text-slate-500">
          {session?.user.name ?? "Assistant vocal IA pour cabinet medical"}
        </p>
      </div>

      <div className="flex items-center gap-4">
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
          IA active
        </span>
        <NotificationsBell />
        <Link
          href="/profile"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white ring-2 ring-transparent transition hover:bg-blue-800 focus:outline-none focus:ring-blue-200"
          aria-label="Ouvrir le profil"
        >
          {initials || "AS"}
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            router.replace("/login");
          }}
          className="h-10 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Deconnexion
        </button>
      </div>
    </header>
  );
}
