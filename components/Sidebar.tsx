"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/calls", label: "Appels" },
  { href: "/appointments", label: "Rendez-vous" },
  { href: "/activity", label: "Activites" },
  { href: "/statistics", label: "Statistiques" },
  { href: "/profile", label: "Profil" },
  { href: "/settings", label: "Parametres" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 min-h-screen bg-blue-950 text-white p-6">
      <h1 className="text-2xl font-bold mb-10">
        Assisto
      </h1>

      <nav className="space-y-4">
        {links.map((link) => {
          const isActive = pathname === link.href;

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`block rounded-lg p-3 transition ${
                isActive ? "bg-blue-800" : "hover:bg-blue-900"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
