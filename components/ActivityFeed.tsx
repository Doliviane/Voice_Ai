"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useActivity } from "@/components/ActivityProvider";
import type { ActivityKind } from "@/types/domain";

type ActivityFilter = ActivityKind | "all";

const filters: Array<{ value: ActivityFilter; label: string }> = [
  { value: "all", label: "Tout" },
  { value: "appointment-created", label: "Appointments" },
  { value: "voice-call-finished", label: "Calls" },
  { value: "user-logged-in", label: "Users" },
  { value: "settings-updated", label: "Settings" },
  { value: "business-added", label: "Business" },
];

const kindMeta: Record<
  ActivityKind,
  {
    label: string;
    badgeClassName: string;
    iconClassName: string;
    lineClassName: string;
  }
> = {
  "appointment-created": {
    label: "Appointment",
    badgeClassName: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    iconClassName: "bg-emerald-100 text-emerald-700 ring-emerald-200",
    lineClassName: "bg-emerald-200",
  },
  "voice-call-finished": {
    label: "Voice call",
    badgeClassName: "bg-blue-50 text-blue-700 ring-blue-200",
    iconClassName: "bg-blue-100 text-blue-700 ring-blue-200",
    lineClassName: "bg-blue-200",
  },
  "user-logged-in": {
    label: "User",
    badgeClassName: "bg-cyan-50 text-cyan-700 ring-cyan-200",
    iconClassName: "bg-cyan-100 text-cyan-700 ring-cyan-200",
    lineClassName: "bg-cyan-200",
  },
  "settings-updated": {
    label: "Settings",
    badgeClassName: "bg-amber-50 text-amber-700 ring-amber-200",
    iconClassName: "bg-amber-100 text-amber-700 ring-amber-200",
    lineClassName: "bg-amber-200",
  },
  "business-added": {
    label: "Business",
    badgeClassName: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200",
    iconClassName: "bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-200",
    lineClassName: "bg-fuchsia-200",
  },
};

function formatActivityTime(occurredAt: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(occurredAt));
}

function ActivityIcon({ kind }: { kind: ActivityKind }) {
  const commonProps = {
    "aria-hidden": true,
    viewBox: "0 0 24 24",
    className: "h-4 w-4",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  if (kind === "appointment-created") {
    return (
      <svg {...commonProps}>
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <path d="M3 10h18" />
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M12 14v5" />
        <path d="M9.5 16.5h5" />
      </svg>
    );
  }

  if (kind === "voice-call-finished") {
    return (
      <svg {...commonProps}>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.35 1.89.67 2.78a2 2 0 0 1-.45 2.11L8.09 9.85a16 16 0 0 0 6.06 6.06l1.24-1.24a2 2 0 0 1 2.11-.45c.89.32 1.82.54 2.78.67A2 2 0 0 1 22 16.92Z" />
        <path d="m15 6 2 2 4-4" />
      </svg>
    );
  }

  if (kind === "user-logged-in") {
    return (
      <svg {...commonProps}>
        <path d="M20 21a8 8 0 0 0-16 0" />
        <circle cx="12" cy="7" r="4" />
        <path d="m16 11 2 2 4-4" />
      </svg>
    );
  }

  if (kind === "settings-updated") {
    return (
      <svg {...commonProps}>
        <path d="M12 15.5A3.5 3.5 0 1 0 12 8a3.5 3.5 0 0 0 0 7.5Z" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 .6 1.65 1.65 0 0 0-.4 1.07V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 8.6 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.06-1H3.5a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 8.6a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6h.1A1.65 1.65 0 0 0 10 3.54V3.5a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.01 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.38.44.72.83.91.2.1.42.15.66.15H21a2 2 0 1 1 0 4h-.09A1.65 1.65 0 0 0 19.4 15Z" />
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <path d="M3 21h18" />
      <path d="M5 21V7l8-4v18" />
      <path d="M19 21V11l-6-4" />
      <path d="M9 9h1" />
      <path d="M9 13h1" />
      <path d="M9 17h1" />
      <path d="M16 13h1" />
      <path d="M16 17h1" />
    </svg>
  );
}

type ActivityFeedProps = {
  variant?: "compact" | "full";
};

export default function ActivityFeed({ variant = "compact" }: ActivityFeedProps) {
  const {
    activities,
    loading,
    error,
    realtimeEnabled,
    toggleRealtime,
    clearActivities,
  } = useActivity();
  const [filter, setFilter] = useState<ActivityFilter>("all");

  const visibleActivities = useMemo(() => {
    return activities.filter((activity) => filter === "all" || activity.kind === filter);
  }, [activities, filter]);
  const displayedActivities =
    variant === "compact" ? visibleActivities.slice(0, 8) : visibleActivities;

  return (
    <section className="overflow-hidden rounded-lg bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            {variant === "compact" ? (
              <Link href="/activity" className="rounded-sm hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-100">
                Activity Feed
              </Link>
            ) : (
              "Activity Feed"
            )}
          </h2>
          <p className="text-sm text-slate-500">
            Timeline des evenements importants du compte
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`h-9 rounded-md px-3 text-sm font-semibold ring-1 ${
                filter === item.value
                  ? "bg-slate-900 text-white ring-slate-900"
                  : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={toggleRealtime}
            className={`h-9 rounded-md px-3 text-sm font-semibold ring-1 ${
              realtimeEnabled
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-slate-100 text-slate-600 ring-slate-200"
            }`}
          >
            Live {realtimeEnabled ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={clearActivities}
            disabled={activities.length === 0}
            className="h-9 rounded-md px-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Vider
          </button>
          {variant === "compact" && (
            <Link
              href="/activity"
              className="flex h-9 items-center rounded-md px-3 text-sm font-semibold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50"
            >
              Voir tout
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="border-b border-rose-200 bg-rose-50 px-6 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="divide-y divide-slate-100">
        {loading ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Chargement de l&apos;activite...
          </div>
        ) : displayedActivities.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Aucune activite pour ce filtre.
          </div>
        ) : (
          displayedActivities.map((activity, index) => {
            const meta = kindMeta[activity.kind];

            return (
              <article
                key={activity.id}
                className="grid gap-4 px-6 py-4 md:grid-cols-[76px_1fr]"
              >
                <time
                  dateTime={activity.occurredAt}
                  className="text-sm font-semibold tabular-nums text-slate-500"
                >
                  {formatActivityTime(activity.occurredAt)}
                </time>

                <div className="relative grid grid-cols-[36px_1fr] gap-3">
                  {index < displayedActivities.length - 1 && (
                    <span
                      className={`absolute left-[17px] top-10 h-[calc(100%+1rem)] w-px ${meta.lineClassName}`}
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full ring-1 ${meta.iconClassName}`}
                  >
                    <ActivityIcon kind={activity.kind} />
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.badgeClassName}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        {activity.actor}
                      </span>
                    </div>
                    <h3 className="mt-1 font-semibold text-slate-900">
                      {activity.title}
                    </h3>
                    <p className="mt-1 text-sm leading-5 text-slate-600">
                      {activity.description}
                    </p>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
