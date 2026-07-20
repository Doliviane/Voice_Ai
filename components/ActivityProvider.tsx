"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/AuthProvider";
import type { Activity, ActivityKind, ActivityTone } from "@/types/domain";

type ActivityInput = Omit<Activity, "id" | "occurredAt" | "clinicId"> & {
  occurredAt?: string;
};

type ActivityState = {
  activities: Activity[];
  loading: boolean;
  error: string | null;
  realtimeEnabled: boolean;
};

type ActivityAction =
  | { type: "load_start" }
  | { type: "load_success"; activities: Activity[] }
  | { type: "set_error"; error: string | null }
  | { type: "add_activity"; activity: Activity }
  | { type: "toggle_realtime" }
  | { type: "clear" };

type ActivityContextValue = ActivityState & {
  addActivity: (activity: ActivityInput) => void;
  toggleRealtime: () => void;
  clearActivities: () => void;
};

const ActivityContext = createContext<ActivityContextValue | null>(null);

const initialState: ActivityState = {
  activities: [],
  loading: true,
  error: null,
  realtimeEnabled: true,
};

const fakeRealtimeActivities: Array<{
  title: string;
  description: string;
  kind: ActivityKind;
  tone: ActivityTone;
  actor: string;
}> = [
  {
    title: "Voice call finished",
    description: "Un appel vocal vient d'etre termine par l'assistant IA.",
    kind: "voice-call-finished",
    tone: "info",
    actor: "Assistant IA",
  },
  {
    title: "Appointment created",
    description: "Un nouveau rendez-vous a ete cree depuis une conversation.",
    kind: "appointment-created",
    tone: "success",
    actor: "Assistant IA",
  },
  {
    title: "User logged in",
    description: "Un utilisateur vient d'acceder au dashboard.",
    kind: "user-logged-in",
    tone: "info",
    actor: "Systeme",
  },
  {
    title: "Settings updated",
    description: "La configuration du cabinet a ete modifiee.",
    kind: "settings-updated",
    tone: "warning",
    actor: "Reception",
  },
  {
    title: "New business added",
    description: "Une nouvelle entite a ete ajoutee au compte.",
    kind: "business-added",
    tone: "success",
    actor: "Systeme",
  },
];

function activityReducer(state: ActivityState, action: ActivityAction): ActivityState {
  switch (action.type) {
    case "load_start":
      return { ...state, loading: true, error: null };
    case "load_success":
      return {
        ...state,
        loading: false,
        error: null,
        activities: action.activities,
      };
    case "set_error":
      return { ...state, loading: false, error: action.error };
    case "add_activity":
      return {
        ...state,
        activities: [action.activity, ...state.activities].slice(0, 30),
      };
    case "toggle_realtime":
      return { ...state, realtimeEnabled: !state.realtimeEnabled };
    case "clear":
      return { ...state, activities: [] };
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

function createActivity(input: ActivityInput, sequence: number): Activity {
  return {
    ...input,
    clinicId: "",
    id: `act-live-${Date.now()}-${sequence}`,
    occurredAt: input.occurredAt ?? new Date().toISOString(),
  };
}

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(activityReducer, initialState);
  const sequenceRef = useRef(0);
  const { session, loading: authLoading } = useAuth();

  useEffect(() => {
    let isMounted = true;
    const activeClinicId = session?.clinic.id ?? "";

    if (authLoading) {
      return;
    }

    if (!activeClinicId) {
      dispatch({ type: "load_success", activities: [] });
      return;
    }

    async function loadActivities() {
      dispatch({ type: "load_start" });

      try {
        const response = await fetch(
          `/api/activity?clinicId=${encodeURIComponent(activeClinicId)}`,
        );

        if (!response.ok) {
          throw new Error(
            await readApiError(response, "Impossible de charger l'activite."),
          );
        }

        const payload = (await response.json()) as { data: Activity[] };

        if (isMounted) {
          dispatch({ type: "load_success", activities: payload.data });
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

    void loadActivities();

    return () => {
      isMounted = false;
    };
  }, [authLoading, session]);

  useEffect(() => {
    if (!state.realtimeEnabled || !session) {
      return;
    }

    const intervalId = window.setInterval(() => {
      const event =
        fakeRealtimeActivities[sequenceRef.current % fakeRealtimeActivities.length];
      sequenceRef.current += 1;

      dispatch({
        type: "add_activity",
        activity: {
          ...createActivity(event, sequenceRef.current),
          clinicId: session.clinic.id,
        },
      });
    }, 12000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [session, state.realtimeEnabled]);

  const value = useMemo<ActivityContextValue>(
    () => ({
      ...state,
      addActivity: (activity) => {
        if (!session) {
          return;
        }

        sequenceRef.current += 1;
        dispatch({
          type: "add_activity",
          activity: {
            ...createActivity(activity, sequenceRef.current),
            clinicId: session.clinic.id,
          },
        });
      },
      toggleRealtime: () => dispatch({ type: "toggle_realtime" }),
      clearActivities: () => dispatch({ type: "clear" }),
    }),
    [session, state],
  );

  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
}

export function useActivity() {
  const context = useContext(ActivityContext);

  if (!context) {
    throw new Error("useActivity must be used inside ActivityProvider.");
  }

  return context;
}
