"use client";

import Image from "next/image";
import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useActivity } from "@/components/ActivityProvider";
import { useAuth } from "@/components/AuthProvider";
import type { UserProfile, UserRole } from "@/types/domain";

type ProfileState = {
  profile: UserProfile | null;
  draft: UserProfile | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  savedMessage: string | null;
};

type ProfileAction =
  | { type: "load_start" }
  | { type: "load_success"; profile: UserProfile }
  | { type: "set_error"; error: string | null }
  | { type: "set_message"; message: string }
  | { type: "update_draft"; changes: Partial<UserProfile> }
  | { type: "reset_draft" }
  | { type: "save_start" }
  | { type: "save_success"; profile: UserProfile; message: string };

const initialState: ProfileState = {
  profile: null,
  draft: null,
  loading: true,
  saving: false,
  error: null,
  savedMessage: null,
};

const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  reception: "Reception",
  manager: "Manager",
};

const editableFieldClass =
  "mt-2 h-11 w-full rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500";

const readonlyFieldClass =
  "mt-2 h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 font-normal text-slate-500 outline-none";

function profileReducer(state: ProfileState, action: ProfileAction): ProfileState {
  switch (action.type) {
    case "load_start":
      return { ...state, loading: true, error: null };
    case "load_success":
      return {
        ...state,
        profile: action.profile,
        draft: action.profile,
        loading: false,
        error: null,
      };
    case "set_error":
      return { ...state, loading: false, saving: false, error: action.error };
    case "set_message":
      return {
        ...state,
        saving: false,
        error: null,
        savedMessage: action.message,
      };
    case "update_draft":
      return {
        ...state,
        draft: state.draft ? { ...state.draft, ...action.changes } : state.draft,
        savedMessage: null,
      };
    case "reset_draft":
      return {
        ...state,
        draft: state.profile,
        error: null,
        savedMessage: null,
      };
    case "save_start":
      return { ...state, saving: true, error: null, savedMessage: null };
    case "save_success":
      return {
        ...state,
        profile: action.profile,
        draft: action.profile,
        saving: false,
        error: null,
        savedMessage: action.message,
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

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function ProfilePanel() {
  const [state, dispatch] = useReducer(profileReducer, initialState);
  const [isEditing, setIsEditing] = useState(false);
  const [passwordPanelOpen, setPasswordPanelOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const { addActivity } = useActivity();
  const { session, updateUser } = useAuth();
  const userId = session?.user.id;

  useEffect(() => {
    let isMounted = true;
    const activeUserId = userId ?? "";

    if (!activeUserId) {
      dispatch({ type: "set_error", error: "Utilisateur non connecte." });
      return;
    }

    async function loadProfile() {
      dispatch({ type: "load_start" });

      try {
        const response = await fetch(
          `/api/profile?userId=${encodeURIComponent(activeUserId)}`,
        );

        if (!response.ok) {
          throw new Error(await readApiError(response, "Impossible de charger le profil."));
        }

        const payload = (await response.json()) as { data: UserProfile };

        if (isMounted) {
          dispatch({ type: "load_success", profile: payload.data });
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

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const hasChanges = useMemo(() => {
    return JSON.stringify(state.profile) !== JSON.stringify(state.draft);
  }, [state.profile, state.draft]);

  async function saveProfile() {
    if (!state.draft) {
      return;
    }

    dispatch({ type: "save_start" });

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...state.draft, userId: state.draft.id }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response, "Impossible de sauvegarder le profil."));
      }

      const payload = (await response.json()) as { data: UserProfile };
      dispatch({
        type: "save_success",
        profile: payload.data,
        message: "Profil sauvegarde.",
      });
      setIsEditing(false);
      updateUser(payload.data);
      addActivity({
        title: "Settings updated",
        description: `${payload.data.name} a mis a jour son profil utilisateur.`,
        kind: "settings-updated",
        tone: "warning",
        actor: payload.data.name,
        relatedId: payload.data.id,
      });
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
    }
  }

  function cancelEdit() {
    dispatch({ type: "reset_draft" });
    setIsEditing(false);
  }

  function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      dispatch({ type: "set_error", error: "Choisis un fichier image." });
      return;
    }

    if (file.size > 1_500_000) {
      dispatch({
        type: "set_error",
        error: "Image trop lourde. Limite demo : 1.5 MB.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        dispatch({ type: "update_draft", changes: { avatarUrl: reader.result } });
        setIsEditing(true);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!state.draft) {
      return;
    }

    if (newPassword !== confirmPassword) {
      dispatch({ type: "set_error", error: "Les nouveaux mots de passe ne correspondent pas." });
      return;
    }

    dispatch({ type: "save_start" });

    try {
      const response = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: state.draft.id,
          currentPassword,
          newPassword,
        }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response, "Impossible de changer le mot de passe."));
      }

      dispatch({ type: "set_message", message: "Mot de passe mis a jour." });
      addActivity({
        title: "Settings updated",
        description: `${state.draft.name} a change son mot de passe.`,
        kind: "settings-updated",
        tone: "warning",
        actor: state.draft.name,
        relatedId: state.draft.id,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordPanelOpen(false);
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
    }
  }

  async function simulateLogin() {
    if (!state.draft) {
      return;
    }

    dispatch({ type: "save_start" });

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: state.draft.id,
          lastLoginAt: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response, "Impossible de mettre a jour la session."));
      }

      const payload = (await response.json()) as { data: UserProfile };
      dispatch({
        type: "save_success",
        profile: payload.data,
        message: "Connexion simulee.",
      });
      updateUser(payload.data);
      addActivity({
        title: "User logged in",
        description: `${payload.data.name} vient d'ouvrir une nouvelle session.`,
        kind: "user-logged-in",
        tone: "info",
        actor: "Systeme",
        relatedId: payload.data.id,
      });
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
    }
  }

  if (state.loading) {
    return (
      <div className="mt-8 rounded-lg bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
        Chargement du profil...
      </div>
    );
  }

  if (!state.draft) {
    return (
      <div className="mt-8 rounded-lg bg-white p-10 text-center text-sm text-rose-700 shadow-sm">
        Profil indisponible.
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <aside className="rounded-lg bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          {state.draft.avatarUrl ? (
            <Image
              src={state.draft.avatarUrl}
              alt={state.draft.name}
              width={80}
              height={80}
              unoptimized
              className="h-20 w-20 rounded-full object-cover ring-2 ring-blue-100"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-700 text-2xl font-bold text-white">
              {getInitials(state.draft.name)}
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold text-slate-900">{state.draft.name}</h2>
            <p className="text-sm text-slate-500">{state.draft.email}</p>
            <span className="mt-2 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
              {roleLabels[state.draft.role]}
            </span>
          </div>
        </div>

        <dl className="mt-8 space-y-4 text-sm">
          <div>
            <dt className="font-medium text-slate-500">Cabinet</dt>
            <dd className="mt-1 text-slate-900">
              {session?.clinic.name ?? state.draft.clinicName}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Entreprise</dt>
            <dd className="mt-1 text-slate-900">
              {session?.clinic.enterpriseName ?? state.draft.enterpriseName}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Entreprise ID</dt>
            <dd className="mt-1 text-slate-900">
              {session?.clinic.enterpriseId ?? state.draft.enterpriseId}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Derniere connexion</dt>
            <dd className="mt-1 text-slate-900">
              {formatDateTime(state.draft.lastLoginAt)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Appareil</dt>
            <dd className="mt-1 text-slate-900">{state.draft.sessionDevice}</dd>
          </div>
        </dl>

        <div className="mt-8 grid gap-2">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            disabled={state.saving || isEditing}
            className="h-11 w-full rounded-md bg-slate-900 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => setPasswordPanelOpen((isOpen) => !isOpen)}
            disabled={state.saving}
            className="h-11 w-full rounded-md border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Change Password
          </button>
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            disabled={state.saving}
            className="h-11 w-full rounded-md border border-blue-200 px-4 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Upload Avatar
          </button>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => void simulateLogin()}
            disabled={state.saving}
            className="h-11 w-full rounded-md border border-cyan-200 px-4 text-sm font-semibold text-cyan-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Simuler connexion
          </button>
        </div>
      </aside>

      <div className="space-y-6">
        <section className="rounded-lg bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Informations personnelles</h2>
              <p className="text-sm text-slate-500">
                Coordonnees et role de l&apos;utilisateur connecte
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isEditing && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  disabled={state.saving}
                  className="h-11 rounded-md border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Annuler
                </button>
              )}
              <button
                type="button"
                onClick={() => void saveProfile()}
                disabled={state.saving || !isEditing || !hasChanges}
                className="h-11 rounded-md bg-slate-900 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Enregistrer
              </button>
            </div>
          </div>

          {state.error && (
            <div className="mt-5 rounded-md bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {state.error}
            </div>
          )}

          {state.savedMessage && (
            <div className="mt-5 rounded-md bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              {state.savedMessage}
            </div>
          )}

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Nom
              <input
                value={state.draft.name}
                disabled={!isEditing}
                onChange={(event) =>
                  dispatch({ type: "update_draft", changes: { name: event.target.value } })
                }
                className={editableFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Email
              <input
                type="email"
                value={state.draft.email}
                disabled={!isEditing}
                onChange={(event) =>
                  dispatch({ type: "update_draft", changes: { email: event.target.value } })
                }
                className={editableFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Telephone
              <input
                value={state.draft.phone}
                disabled={!isEditing}
                onChange={(event) =>
                  dispatch({ type: "update_draft", changes: { phone: event.target.value } })
                }
                className={editableFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Role
              <select
                value={state.draft.role}
                disabled={!isEditing}
                onChange={(event) =>
                  dispatch({
                    type: "update_draft",
                    changes: { role: event.target.value as UserRole },
                  })
                }
                className={editableFieldClass}
              >
                <option value="admin">Admin</option>
                <option value="reception">Reception</option>
                <option value="manager">Manager</option>
              </select>
            </label>
          </div>
        </section>

        {passwordPanelOpen && (
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <div className="border-b border-slate-200 pb-5">
              <h2 className="text-xl font-bold text-slate-900">Change Password</h2>
              <p className="text-sm text-slate-500">
                Mets a jour le mot de passe du compte connecte.
              </p>
            </div>

            <form
              onSubmit={(event) => void changePassword(event)}
              className="mt-6 grid gap-4 md:grid-cols-3"
            >
              <label className="text-sm font-medium text-slate-700">
                Ancien mot de passe
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className={editableFieldClass}
                  autoComplete="current-password"
                  required
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Nouveau mot de passe
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={editableFieldClass}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Confirmer
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={editableFieldClass}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </label>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={state.saving}
                  className="h-11 rounded-md bg-slate-900 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Enregistrer le mot de passe
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-lg bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Preferences</h2>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Cabinet
              <input
                value={state.draft.clinicName}
                disabled={!isEditing}
                onChange={(event) =>
                  dispatch({
                    type: "update_draft",
                    changes: { clinicName: event.target.value },
                  })
                }
                className={editableFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Entreprise ID
              <input
                value={state.draft.enterpriseId}
                readOnly
                className={readonlyFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Nom entreprise
              <input
                value={state.draft.enterpriseName}
                readOnly
                className={readonlyFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Fuseau horaire
              <input
                value={state.draft.timezone}
                disabled={!isEditing}
                onChange={(event) =>
                  dispatch({
                    type: "update_draft",
                    changes: { timezone: event.target.value },
                  })
                }
                className={editableFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Langue
              <select
                value={state.draft.language}
                disabled={!isEditing}
                onChange={(event) =>
                  dispatch({
                    type: "update_draft",
                    changes: { language: event.target.value as UserProfile["language"] },
                  })
                }
                className={editableFieldClass}
              >
                <option value="fr">Francais</option>
                <option value="de">Deutsch</option>
                <option value="en">English</option>
              </select>
            </label>
            <div className="space-y-3">
              <label className="flex items-center justify-between gap-4 rounded-md border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
                Notifications
                <input
                  type="checkbox"
                  checked={state.draft.notificationsEnabled}
                  disabled={!isEditing}
                  onChange={(event) =>
                    dispatch({
                      type: "update_draft",
                      changes: { notificationsEnabled: event.target.checked },
                    })
                  }
                  className="h-4 w-4 disabled:cursor-not-allowed"
                />
              </label>
              <label className="flex items-center justify-between gap-4 rounded-md border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
                Resume IA quotidien
                <input
                  type="checkbox"
                  checked={state.draft.aiDigestEnabled}
                  disabled={!isEditing}
                  onChange={(event) =>
                    dispatch({
                      type: "update_draft",
                      changes: { aiDigestEnabled: event.target.checked },
                    })
                  }
                  className="h-4 w-4 disabled:cursor-not-allowed"
                />
              </label>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
