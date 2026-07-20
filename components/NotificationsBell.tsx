"use client";

import { useEffect, useMemo, useReducer, useRef } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { Notification, NotificationKind, NotificationTone } from "@/types/domain";

type NotificationsState = {
  notifications: Notification[];
  open: boolean;
  loading: boolean;
  error: string | null;
  realtimeEnabled: boolean;
};

type NotificationsAction =
  | { type: "load_start" }
  | { type: "load_success"; notifications: Notification[] }
  | { type: "set_error"; error: string | null }
  | { type: "toggle_open" }
  | { type: "close" }
  | { type: "toggle_realtime" }
  | { type: "add_notification"; notification: Notification }
  | { type: "mark_one_read"; id: string }
  | { type: "mark_all_read" }
  | { type: "remove_notification"; id: string };

const initialState: NotificationsState = {
  notifications: [],
  open: false,
  loading: true,
  error: null,
  realtimeEnabled: true,
};

const fakeRealtimeEvents: Array<{
  title: string;
  message: string;
  kind: NotificationKind;
  tone: NotificationTone;
}> = [
  {
    title: "Nouvel appel entrant",
    message: "L'assistant IA traite un appel de Clara Meyer.",
    kind: "call",
    tone: "info",
  },
  {
    title: "Escalade reception",
    message: "Un appel medical sensible demande une validation humaine.",
    kind: "call",
    tone: "urgent",
  },
  {
    title: "RDV confirme",
    message: "Un patient vient de confirmer son creneau par telephone.",
    kind: "appointment",
    tone: "success",
  },
  {
    title: "Creneau a verifier",
    message: "Deux demandes ciblent le meme medecin a une heure proche.",
    kind: "appointment",
    tone: "warning",
  },
  {
    title: "Qualite IA",
    message: "La confiance moyenne reste au-dessus de 90%.",
    kind: "system",
    tone: "success",
  },
];

const toneStyles: Record<NotificationTone, string> = {
  info: "bg-blue-50 text-blue-700 ring-blue-200",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warning: "bg-amber-50 text-amber-700 ring-amber-200",
  urgent: "bg-rose-50 text-rose-700 ring-rose-200",
};

const kindLabels: Record<NotificationKind, string> = {
  call: "Appel",
  appointment: "RDV",
  system: "Systeme",
};

function notificationsReducer(
  state: NotificationsState,
  action: NotificationsAction,
): NotificationsState {
  switch (action.type) {
    case "load_start":
      return { ...state, loading: true, error: null };
    case "load_success":
      return {
        ...state,
        loading: false,
        error: null,
        notifications: action.notifications,
      };
    case "set_error":
      return { ...state, loading: false, error: action.error };
    case "toggle_open":
      return { ...state, open: !state.open };
    case "close":
      return { ...state, open: false };
    case "toggle_realtime":
      return { ...state, realtimeEnabled: !state.realtimeEnabled };
    case "add_notification":
      return {
        ...state,
        notifications: [action.notification, ...state.notifications].slice(0, 12),
      };
    case "mark_one_read":
      return {
        ...state,
        notifications: state.notifications.map((notification) =>
          notification.id === action.id ? { ...notification, unread: false } : notification,
        ),
      };
    case "mark_all_read":
      return {
        ...state,
        notifications: state.notifications.map((notification) => ({
          ...notification,
          unread: false,
        })),
      };
    case "remove_notification":
      return {
        ...state,
        notifications: state.notifications.filter(
          (notification) => notification.id !== action.id,
        ),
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

function createRealtimeNotification(sequence: number): Notification {
  const event = fakeRealtimeEvents[sequence % fakeRealtimeEvents.length];

  return {
    id: `notif-live-${Date.now()}-${sequence}`,
    clinicId: "",
    title: event.title,
    message: event.message,
    kind: event.kind,
    tone: event.tone,
    unread: true,
    timeLabel: "a l'instant",
  };
}

function BellIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 7h18s-3 0-3-7" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

export default function NotificationsBell() {
  const [state, dispatch] = useReducer(notificationsReducer, initialState);
  const sequenceRef = useRef(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const { session } = useAuth();

  useEffect(() => {
    let isMounted = true;
    const activeClinicId = session?.clinic.id ?? "";

    if (!activeClinicId) {
      dispatch({ type: "load_success", notifications: [] });
      return;
    }

    async function loadNotifications() {
      dispatch({ type: "load_start" });

      try {
        const response = await fetch(
          `/api/notifications?clinicId=${encodeURIComponent(activeClinicId)}`,
        );

        if (!response.ok) {
          throw new Error(
            await readApiError(response, "Impossible de charger les notifications."),
          );
        }

        const payload = (await response.json()) as { data: Notification[] };

        if (isMounted) {
          dispatch({ type: "load_success", notifications: payload.data });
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

    void loadNotifications();

    return () => {
      isMounted = false;
    };
  }, [session]);

  useEffect(() => {
    if (!state.realtimeEnabled) {
      return;
    }

    const intervalId = window.setInterval(() => {
      sequenceRef.current += 1;
      dispatch({
        type: "add_notification",
        notification: {
          ...createRealtimeNotification(sequenceRef.current),
          clinicId: session?.clinic.id ?? "",
        },
      });
    }, 8000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [session, state.realtimeEnabled]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!panelRef.current?.contains(event.target as Node)) {
        dispatch({ type: "close" });
      }
    }

    if (state.open) {
      document.addEventListener("pointerdown", handlePointerDown);
    }

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [state.open]);

  const unreadCount = useMemo(
    () => state.notifications.filter((notification) => notification.unread).length,
    [state.notifications],
  );

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => dispatch({ type: "toggle_open" })}
        className="relative flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-100"
        aria-label="Ouvrir les notifications"
        aria-expanded={state.open}
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold leading-none text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {state.open && (
        <div className="absolute right-0 z-20 mt-3 w-[360px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-3">
            <div>
              <h3 className="font-semibold text-slate-900">Notifications</h3>
              <p className="text-xs text-slate-500">
                {state.realtimeEnabled ? "Realtime fake active" : "Realtime fake pause"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dispatch({ type: "toggle_realtime" })}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ${
                state.realtimeEnabled
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-slate-100 text-slate-600 ring-slate-200"
              }`}
            >
              {state.realtimeEnabled ? "On" : "Off"}
            </button>
          </div>

          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2">
            <span className="text-xs font-medium text-slate-500">
              {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
            </span>
            <button
              type="button"
              onClick={() => dispatch({ type: "mark_all_read" })}
              className="text-xs font-semibold text-blue-700 disabled:cursor-not-allowed disabled:text-slate-400"
              disabled={unreadCount === 0}
            >
              Tout lire
            </button>
          </div>

          {state.error && (
            <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {state.error}
            </div>
          )}

          <div className="max-h-[420px] overflow-y-auto">
            {state.loading ? (
              <div className="px-4 py-8 text-center text-sm text-slate-500">
                Chargement...
              </div>
            ) : state.notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-500">
                Aucune notification.
              </div>
            ) : (
              state.notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`border-b border-slate-100 px-4 py-3 last:border-none ${
                    notification.unread ? "bg-blue-50/40" : "bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-1 flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                            toneStyles[notification.tone]
                          }`}
                        >
                          {kindLabels[notification.kind]}
                        </span>
                        <span className="text-xs text-slate-400">
                          {notification.timeLabel}
                        </span>
                      </div>
                      <p className="font-medium text-slate-900">{notification.title}</p>
                      <p className="mt-1 text-sm leading-5 text-slate-600">
                        {notification.message}
                      </p>
                    </div>

                    {notification.unread && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </div>

                  <div className="mt-3 flex gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: "mark_one_read", id: notification.id })
                      }
                      disabled={!notification.unread}
                      className="text-xs font-semibold text-blue-700 disabled:cursor-not-allowed disabled:text-slate-400"
                    >
                      Lire
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: "remove_notification", id: notification.id })
                      }
                      className="text-xs font-semibold text-rose-700"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
