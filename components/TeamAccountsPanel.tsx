"use client";

import { useEffect, useReducer, useState, type FormEvent } from "react";
import { useActivity } from "@/components/ActivityProvider";
import { useAuth } from "@/components/AuthProvider";
import type { UserProfile, UserRole } from "@/types/domain";

type TeamState = {
  users: UserProfile[];
  loading: boolean;
  submitting: boolean;
  error: string | null;
  message: string | null;
};

type TeamAction =
  | { type: "load_start" }
  | { type: "load_success"; users: UserProfile[] }
  | { type: "set_error"; error: string | null }
  | { type: "submit_start" }
  | { type: "add_user"; user: UserProfile };

const initialState: TeamState = {
  users: [],
  loading: true,
  submitting: false,
  error: null,
  message: null,
};

const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  reception: "Reception",
  manager: "Manager",
};

function teamReducer(state: TeamState, action: TeamAction): TeamState {
  switch (action.type) {
    case "load_start":
      return { ...state, loading: true, error: null };
    case "load_success":
      return {
        ...state,
        users: action.users,
        loading: false,
        error: null,
      };
    case "set_error":
      return {
        ...state,
        loading: false,
        submitting: false,
        error: action.error,
      };
    case "submit_start":
      return { ...state, submitting: true, error: null, message: null };
    case "add_user":
      return {
        ...state,
        users: [action.user, ...state.users],
        submitting: false,
        error: null,
        message: "Compte personnel cree.",
      };
    default:
      return state;
  }
}

async function readApiError(response: Response, fallback: string) {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? fallback;
  } catch {
    return fallback;
  }
}

export default function TeamAccountsPanel() {
  const [state, dispatch] = useReducer(teamReducer, initialState);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("reception");
  const [password, setPassword] = useState("demo123");
  const { session } = useAuth();
  const { addActivity } = useActivity();
  const clinic = session?.clinic;
  const clinicId = clinic?.id;

  useEffect(() => {
    let isMounted = true;
    const activeClinicId = clinicId ?? "";

    if (!activeClinicId) {
      dispatch({ type: "load_success", users: [] });
      return;
    }

    async function loadUsers() {
      dispatch({ type: "load_start" });

      try {
        const response = await fetch(
          `/api/users?clinicId=${encodeURIComponent(activeClinicId)}`,
        );

        if (!response.ok) {
          throw new Error(
            await readApiError(response, "Impossible de charger le personnel."),
          );
        }

        const payload = (await response.json()) as { data: UserProfile[] };

        if (isMounted) {
          dispatch({ type: "load_success", users: payload.data });
        }
      } catch (error) {
        if (isMounted) {
          dispatch({
            type: "set_error",
            error: error instanceof Error ? error.message : "Erreur inconnue.",
          });
        }
      }
    }

    void loadUsers();

    return () => {
      isMounted = false;
    };
  }, [clinicId]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!clinicId) {
      return;
    }

    if (!name.trim() || !email.trim() || !password.trim()) {
      dispatch({ type: "set_error", error: "Nom, email et mot de passe sont requis." });
      return;
    }

    dispatch({ type: "submit_start" });

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicId,
          enterpriseId: clinic?.enterpriseId,
          enterpriseName: clinic?.enterpriseName,
          name,
          email,
          role,
          password,
          phone: "",
          language: session?.user.language ?? "fr",
          timezone: session?.user.timezone ?? "Europe/Berlin",
        }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response, "Impossible de creer le compte."));
      }

      const payload = (await response.json()) as { data: UserProfile };
      dispatch({ type: "add_user", user: payload.data });
      addActivity({
        title: "Settings updated",
        description: `${payload.data.name} a ete ajoute au personnel du cabinet.`,
        kind: "settings-updated",
        tone: "success",
        actor: session?.user.name ?? "Admin",
        relatedId: payload.data.id,
      });
      setName("");
      setEmail("");
      setPassword("demo123");
      setRole("reception");
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
    }
  }

  return (
    <section className="rounded-lg bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-5">
        <h2 className="text-xl font-bold text-slate-900">Personnel du cabinet</h2>
        <p className="text-sm text-slate-500">
          Comptes personnels rattaches a {clinic?.enterpriseName ?? clinic?.name}.
        </p>
        <p className="text-xs font-medium text-slate-500">
          ID entreprise :{" "}
          <span className="font-semibold text-slate-800">{clinic?.enterpriseId}</span>
        </p>
      </div>

      {state.error && (
        <div className="mt-5 rounded-md bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {state.error}
        </div>
      )}

      {state.message && (
        <div className="mt-5 rounded-md bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {state.message}
        </div>
      )}

      <form onSubmit={(event) => void createUser(event)} className="mt-6 grid gap-4 lg:grid-cols-6">
        <input
          value={clinic?.enterpriseId ?? ""}
          readOnly
          className="h-11 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 outline-none"
          placeholder="Entreprise ID"
          aria-label="Entreprise ID"
        />
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          placeholder="Nom du membre"
        />
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          placeholder="email@cabinet.com"
        />
        <select
          value={role}
          onChange={(event) => setRole(event.target.value as UserRole)}
          className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option value="reception">Reception</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin</option>
        </select>
        <input
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          placeholder="Mot de passe"
        />
        <button
          type="submit"
          disabled={state.submitting}
          className="h-11 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Creer compte
        </button>
      </form>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[840px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="px-4 py-3 font-medium">Nom</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Entreprise ID</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Derniere connexion</th>
            </tr>
          </thead>
          <tbody>
            {state.loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Chargement du personnel...
                </td>
              </tr>
            ) : (
              state.users.map((user) => (
                <tr key={user.id} className="border-b border-slate-100 last:border-none">
                  <td className="px-4 py-3 font-medium text-slate-900">{user.name}</td>
                  <td className="px-4 py-3 text-slate-600">{user.email}</td>
                  <td className="px-4 py-3 text-slate-600">{user.enterpriseId}</td>
                  <td className="px-4 py-3 text-slate-600">{roleLabels[user.role]}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Intl.DateTimeFormat("fr-FR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(user.lastLoginAt))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
