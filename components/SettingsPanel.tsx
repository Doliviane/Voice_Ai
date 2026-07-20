"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useActivity } from "@/components/ActivityProvider";
import { useAuth } from "@/components/AuthProvider";

const TeamAccountsPanel = dynamic(() => import("@/components/TeamAccountsPanel"), {
  loading: () => (
    <section className="rounded-lg bg-white p-6 text-sm text-slate-500 shadow-sm">
      Chargement du personnel...
    </section>
  ),
});

type SettingsTab =
  | "general"
  | "notifications"
  | "security"
  | "appearance"
  | "ai";

type SettingsState = {
  companyName: string;
  language: "Francais" | "Deutsch" | "English";
  timezone: string;
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  twoFactorEnabled: boolean;
  themeMode: "light" | "dark";
  accentColor: string;
  voiceLanguage: "Francais" | "Deutsch" | "English";
  voiceModel: "Standard" | "Warm" | "Professional" | "Fast";
  greetingMessage: string;
};

const tabs: { id: SettingsTab; label: string }[] = [
  { id: "general", label: "General" },
  { id: "notifications", label: "Notifications" },
  { id: "security", label: "Security" },
  { id: "appearance", label: "Appearance" },
  { id: "ai", label: "AI Settings" },
];

const accentColors = [
  { name: "Blue", value: "#2563eb" },
  { name: "Emerald", value: "#059669" },
  { name: "Rose", value: "#e11d48" },
  { name: "Amber", value: "#d97706" },
  { name: "Slate", value: "#0f172a" },
];

const fieldClass =
  "mt-2 h-11 w-full rounded-md border border-slate-300 px-3 text-sm font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const textareaClass =
  "mt-2 min-h-28 w-full rounded-md border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function formatSavedTime() {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-md border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
      {label}
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4"
      />
    </label>
  );
}

export default function SettingsPanel() {
  const { addActivity } = useActivity();
  const { session } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [businessName, setBusinessName] = useState("Praxis Mitte");
  const [settings, setSettings] = useState<SettingsState>({
    companyName: session?.clinic.enterpriseName ?? session?.clinic.name ?? "",
    language:
      session?.user.language === "de"
        ? "Deutsch"
        : session?.user.language === "en"
          ? "English"
          : "Francais",
    timezone: session?.user.timezone ?? "Europe/Berlin",
    emailNotifications: true,
    smsNotifications: false,
    pushNotifications: true,
    twoFactorEnabled: false,
    themeMode: "light",
    accentColor: "#2563eb",
    voiceLanguage: "Francais",
    voiceModel: "Warm",
    greetingMessage:
      "Bonjour, vous etes bien au cabinet. Comment puis-je vous aider aujourd'hui ?",
  });

  const activeTabLabel = useMemo(
    () => tabs.find((tab) => tab.id === activeTab)?.label ?? "General",
    [activeTab],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = settings.themeMode;
    document.documentElement.style.colorScheme = settings.themeMode;
    document.documentElement.style.setProperty("--assisto-accent", settings.accentColor);
  }, [settings.accentColor, settings.themeMode]);

  function updateSettings(changes: Partial<SettingsState>) {
    setSettings((current) => ({ ...current, ...changes }));
    setSavedAt(null);
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    addActivity({
      title: "Settings updated",
      description: `${activeTabLabel} settings updated.`,
      kind: "settings-updated",
      tone: "warning",
      actor: session?.user.name ?? "Reception",
    });
    setSavedAt(formatSavedTime());
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordStatus(null);
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("Les nouveaux mots de passe ne correspondent pas.");
      return;
    }

    try {
      const response = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: session?.user.id,
          currentPassword,
          newPassword,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Impossible de changer le mot de passe.");
      }

      addActivity({
        title: "Settings updated",
        description: "Password settings updated.",
        kind: "settings-updated",
        tone: "warning",
        actor: session?.user.name ?? "Admin",
      });
      setPasswordStatus("Mot de passe mis a jour.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : "Impossible de changer le mot de passe.",
      );
    }
  }

  function addBusiness() {
    addActivity({
      title: "New business added",
      description: `${businessName || "Nouvelle entite"} a ete ajoute au compte.`,
      kind: "business-added",
      tone: "success",
      actor: session?.user.name ?? "Admin",
    });
  }

  return (
    <div className="mt-8 space-y-6">
      <section className="rounded-lg bg-white p-6 shadow-sm">
        <div className="overflow-x-auto border-b border-slate-200 pb-4">
          <div className="flex min-w-max gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSavedAt(null);
                  setPasswordStatus(null);
                  setPasswordError(null);
                }}
                className={`h-10 rounded-md px-4 text-sm font-semibold ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
                style={
                  activeTab === tab.id
                    ? { backgroundColor: settings.accentColor }
                    : undefined
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === "general" && (
          <form onSubmit={(event) => saveSettings(event)} className="mt-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <label className="text-sm font-medium text-slate-700">
                Company name
                <input
                  value={settings.companyName}
                  onChange={(event) => updateSettings({ companyName: event.target.value })}
                  className={fieldClass}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Language
                <select
                  value={settings.language}
                  onChange={(event) =>
                    updateSettings({
                      language: event.target.value as SettingsState["language"],
                    })
                  }
                  className={fieldClass}
                >
                  <option>Francais</option>
                  <option>Deutsch</option>
                  <option>English</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Timezone
                <input
                  value={settings.timezone}
                  onChange={(event) => updateSettings({ timezone: event.target.value })}
                  className={fieldClass}
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
              <label className="text-sm font-medium text-slate-700">
                New business
                <input
                  value={businessName}
                  onChange={(event) => setBusinessName(event.target.value)}
                  className={fieldClass}
                  placeholder="Nom du business"
                />
              </label>
              <button
                type="button"
                onClick={addBusiness}
                className="h-11 rounded-md border border-fuchsia-200 px-4 text-sm font-semibold text-fuchsia-700 hover:bg-fuchsia-50"
              >
                Ajouter business
              </button>
            </div>

            <SaveRow savedAt={savedAt} />
          </form>
        )}

        {activeTab === "notifications" && (
          <form onSubmit={(event) => saveSettings(event)} className="mt-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <Toggle
                label="Email notifications"
                checked={settings.emailNotifications}
                onChange={(checked) => updateSettings({ emailNotifications: checked })}
              />
              <Toggle
                label="SMS notifications"
                checked={settings.smsNotifications}
                onChange={(checked) => updateSettings({ smsNotifications: checked })}
              />
              <Toggle
                label="Push notifications"
                checked={settings.pushNotifications}
                onChange={(checked) => updateSettings({ pushNotifications: checked })}
              />
            </div>

            <SaveRow savedAt={savedAt} />
          </form>
        )}

        {activeTab === "security" && (
          <div className="mt-6 space-y-6">
            <form onSubmit={(event) => void changePassword(event)} className="grid gap-4 md:grid-cols-3">
              <label className="text-sm font-medium text-slate-700">
                Current password
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className={fieldClass}
                  autoComplete="current-password"
                  required
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                New password
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={fieldClass}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Confirm password
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={fieldClass}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </label>

              <div className="flex flex-wrap items-center gap-3 md:col-span-3">
                <button
                  type="submit"
                  className="h-11 rounded-md bg-slate-900 px-5 text-sm font-semibold text-white"
                >
                  Change password
                </button>
                {passwordStatus && (
                  <span className="text-sm font-medium text-emerald-700">
                    {passwordStatus}
                  </span>
                )}
                {passwordError && (
                  <span className="text-sm font-medium text-rose-700">
                    {passwordError}
                  </span>
                )}
              </div>
            </form>

            <Toggle
              label="Two-factor authentication"
              checked={settings.twoFactorEnabled}
              onChange={(checked) => updateSettings({ twoFactorEnabled: checked })}
            />
          </div>
        )}

        {activeTab === "appearance" && (
          <form onSubmit={(event) => saveSettings(event)} className="mt-6 space-y-6">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
              <div className="space-y-5">
                <fieldset>
                  <legend className="text-sm font-medium text-slate-700">
                    Dark / Light mode
                  </legend>
                  <div className="mt-2 grid grid-cols-2 gap-2 rounded-md bg-slate-100 p-1">
                    {(["light", "dark"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateSettings({ themeMode: mode })}
                        className={`h-10 rounded px-3 text-sm font-semibold capitalize ${
                          settings.themeMode === mode
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-500"
                        }`}
                        style={
                          settings.themeMode === mode
                            ? { borderTop: `3px solid ${settings.accentColor}` }
                            : undefined
                        }
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="text-sm font-medium text-slate-700">
                    Accent color
                  </legend>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {accentColors.map((color) => (
                      <button
                        key={color.value}
                        type="button"
                        onClick={() => updateSettings({ accentColor: color.value })}
                        aria-label={color.name}
                        className={`h-9 w-9 rounded-full border-2 ${
                          settings.accentColor === color.value
                            ? "border-slate-900"
                            : "border-white ring-1 ring-slate-200"
                        }`}
                        style={{ backgroundColor: color.value }}
                      />
                    ))}
                  </div>
                </fieldset>
              </div>

              <div
                className={`rounded-lg border p-5 ${
                  settings.themeMode === "dark"
                    ? "border-slate-700 bg-slate-950 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-900"
                }`}
              >
                <div
                  className="h-2 w-20 rounded-full"
                  style={{ backgroundColor: settings.accentColor }}
                />
                <p className="mt-4 text-sm font-semibold">{settings.companyName}</p>
                <p
                  className={`mt-1 text-xs ${
                    settings.themeMode === "dark" ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {settings.themeMode === "dark" ? "Dark mode" : "Light mode"}
                </p>
              </div>
            </div>

            <SaveRow savedAt={savedAt} />
          </form>
        )}

        {activeTab === "ai" && (
          <form onSubmit={(event) => saveSettings(event)} className="mt-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Voice language
                <select
                  value={settings.voiceLanguage}
                  onChange={(event) =>
                    updateSettings({
                      voiceLanguage: event.target.value as SettingsState["voiceLanguage"],
                    })
                  }
                  className={fieldClass}
                >
                  <option>Francais</option>
                  <option>Deutsch</option>
                  <option>English</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Voice model
                <select
                  value={settings.voiceModel}
                  onChange={(event) =>
                    updateSettings({
                      voiceModel: event.target.value as SettingsState["voiceModel"],
                    })
                  }
                  className={fieldClass}
                >
                  <option>Standard</option>
                  <option>Warm</option>
                  <option>Professional</option>
                  <option>Fast</option>
                </select>
              </label>
            </div>

            <label className="block text-sm font-medium text-slate-700">
              Greeting message
              <textarea
                value={settings.greetingMessage}
                onChange={(event) => updateSettings({ greetingMessage: event.target.value })}
                className={textareaClass}
              />
            </label>

            <SaveRow savedAt={savedAt} />
          </form>
        )}
      </section>

      <TeamAccountsPanel />
    </div>
  );
}

function SaveRow({ savedAt }: { savedAt: string | null }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
      <button
        type="submit"
        className="h-11 rounded-md bg-slate-900 px-6 text-sm font-semibold text-white"
      >
        Enregistrer
      </button>

      {savedAt && (
        <p className="text-sm font-medium text-emerald-700">
          Parametres enregistres a {savedAt}.
        </p>
      )}
    </div>
  );
}
