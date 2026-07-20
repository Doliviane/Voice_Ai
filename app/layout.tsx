import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { ActivityProvider } from "@/components/ActivityProvider";
import { AuthProvider } from "@/components/AuthProvider";

export const metadata: Metadata = {
  title: "Assisto Solutions Dashboard",
  description: "AI Voice Agent dashboard for clinics and businesses",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full">
        <AuthProvider>
          <ActivityProvider>
            <AppShell>{children}</AppShell>
          </ActivityProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
