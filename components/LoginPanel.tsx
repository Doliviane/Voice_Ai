"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";

const demoAccounts = [
  {
    email: "dolivia@example.com",
    enterpriseIdentifier: "assistosolution-berlin",
    label: "Admin - Assisto Clinic Berlin",
  },
  {
    email: "anna@assisto-clinic.de",
    enterpriseIdentifier: "assistosolution-berlin",
    label: "Reception - Assisto Clinic Berlin",
  },
  {
    email: "marie@saint-laurent.fr",
    enterpriseIdentifier: "saint-laurent-paris",
    label: "Admin - Centre Medical Saint-Laurent",
  },
];

export default function LoginPanel() {
  const router = useRouter();
  const { login, loading, error } = useAuth();
  const [email, setEmail] = useState("dolivia@example.com");
  const [password, setPassword] = useState("demo123");
  const [enterpriseIdentifier, setEnterpriseIdentifier] = useState(
    "assistosolution-berlin",
  );

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const authenticated = await login(email, password, enterpriseIdentifier);

    if (authenticated) {
      router.replace("/");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-lg bg-white shadow-sm lg:grid-cols-[1fr_420px]">
        <section className="bg-blue-950 p-8 text-white">
          <h1 className="text-3xl font-bold">AssistoSolution</h1>
          <p className="mt-3 max-w-md text-blue-100">
            Plateforme multi-cabinets pour assistant vocal IA medical.
          </p>

          <div className="mt-10 space-y-4 text-sm text-blue-50">
            <div className="rounded-lg bg-white/10 p-4">
              Chaque cabinet a son propre espace, ses appels et ses rendez-vous.
            </div>
            <div className="rounded-lg bg-white/10 p-4">
              Chaque membre se connecte avec son email et son mot de passe.
            </div>
            <div className="rounded-lg bg-white/10 p-4">
              Demo uniquement : mot de passe commun <strong>demo123</strong>.
            </div>
          </div>
        </section>

        <section className="p-8">
          <h2 className="text-2xl font-bold text-slate-900">Connexion</h2>
          <p className="mt-2 text-sm text-slate-500">
            Choisis un compte demo ou saisis l&apos;entreprise de ton cabinet.
          </p>

          <form onSubmit={(event) => void submitLogin(event)} className="mt-8 space-y-5">
            <label className="block text-sm font-medium text-slate-700">
              Entreprise ID ou nom du cabinet
              <input
                value={enterpriseIdentifier}
                onChange={(event) => setEnterpriseIdentifier(event.target.value)}
                className="mt-2 h-11 w-full rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="assistosolution-berlin"
                autoComplete="organization"
                required
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 h-11 w-full rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                autoComplete="email"
                required
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Mot de passe
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 h-11 w-full rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                autoComplete="current-password"
                required
              />
            </label>

            {error && (
              <div className="rounded-md bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-md bg-slate-900 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Se connecter
            </button>
          </form>

          <div className="mt-8">
            <h3 className="text-sm font-semibold text-slate-900">Comptes demo</h3>
            <div className="mt-3 space-y-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword("demo123");
                    setEnterpriseIdentifier(account.enterpriseIdentifier);
                  }}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-left text-sm hover:bg-slate-50"
                >
                  <span className="font-medium text-slate-900">{account.label}</span>
                  <span className="block text-xs text-slate-500">{account.email}</span>
                  <span className="block text-xs text-slate-500">
                    {account.enterpriseIdentifier}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
