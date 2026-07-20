"use client";

import { useEffect, useMemo, useReducer } from "react";
import { useActivity } from "@/components/ActivityProvider";
import { useAuth } from "@/components/AuthProvider";
import { formatDate, formatDuration } from "@/lib/formatters";
import { matchesQuery, paginateItems } from "@/lib/list";
import type { Appointment, Call, CallStatus } from "@/types/domain";
import Pagination from "@/components/Pagination";
import StatusBadge from "@/components/StatusBadge";

type CallFilter = CallStatus | "all";

type CallsState = {
  calls: Call[];
  loading: boolean;
  error: string | null;
  query: string;
  statusFilter: CallFilter;
  page: number;
  pageSize: number;
  busyCallId: string | null;
};

type CallsAction =
  | { type: "load_start" }
  | { type: "load_success"; calls: Call[] }
  | { type: "set_error"; error: string | null }
  | { type: "set_query"; query: string }
  | { type: "set_status_filter"; statusFilter: CallFilter }
  | { type: "set_page"; page: number }
  | { type: "set_page_size"; pageSize: number }
  | { type: "set_busy_call"; busyCallId: string | null }
  | { type: "update_call"; call: Call }
  | { type: "remove_call"; id: string };

const initialState: CallsState = {
  calls: [],
  loading: true,
  error: null,
  query: "",
  statusFilter: "all",
  page: 1,
  pageSize: 5,
  busyCallId: null,
};

const statusFilters: Array<{ value: CallFilter; label: string }> = [
  { value: "all", label: "Tous les statuts" },
  { value: "resolved", label: "Resolus" },
  { value: "pending", label: "A traiter" },
  { value: "missed", label: "Manques" },
  { value: "escalated", label: "Escalades" },
];

function callsReducer(state: CallsState, action: CallsAction): CallsState {
  switch (action.type) {
    case "load_start":
      return { ...state, loading: true, error: null };
    case "load_success":
      return { ...state, calls: action.calls, loading: false, error: null };
    case "set_error":
      return { ...state, loading: false, error: action.error };
    case "set_query":
      return { ...state, query: action.query, page: 1 };
    case "set_status_filter":
      return { ...state, statusFilter: action.statusFilter, page: 1 };
    case "set_page":
      return { ...state, page: action.page };
    case "set_page_size":
      return { ...state, pageSize: action.pageSize, page: 1 };
    case "set_busy_call":
      return { ...state, busyCallId: action.busyCallId };
    case "update_call":
      return {
        ...state,
        calls: state.calls.map((call) => (call.id === action.call.id ? action.call : call)),
      };
    case "remove_call":
      return {
        ...state,
        calls: state.calls.filter((call) => call.id !== action.id),
      };
    default:
      return state;
  }
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00`);
  value.setDate(value.getDate() + days);
  return value.toISOString().slice(0, 10);
}

async function readApiError(response: Response, fallback: string) {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? fallback;
  } catch {
    return fallback;
  }
}

export default function CallsManager() {
  const [state, dispatch] = useReducer(callsReducer, initialState);
  const { addActivity } = useActivity();
  const { session } = useAuth();
  const clinicId = session?.clinic.id;

  useEffect(() => {
    let isMounted = true;
    const activeClinicId = clinicId ?? "";

    if (!activeClinicId) {
      dispatch({ type: "load_success", calls: [] });
      return;
    }

    async function loadCalls() {
      dispatch({ type: "load_start" });

      try {
        const response = await fetch(
          `/api/calls?clinicId=${encodeURIComponent(activeClinicId)}`,
        );

        if (!response.ok) {
          throw new Error(await readApiError(response, "Impossible de charger les appels."));
        }

        const payload = (await response.json()) as { data: Call[] };

        if (isMounted) {
          dispatch({ type: "load_success", calls: payload.data });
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

    void loadCalls();

    return () => {
      isMounted = false;
    };
  }, [clinicId]);

  const filteredCalls = useMemo(() => {
    return state.calls.filter((call) => {
      const statusMatches = state.statusFilter === "all" || call.status === state.statusFilter;
      const searchMatches = matchesQuery(call, state.query, [
        (item) => item.patient,
        (item) => item.phone,
        (item) => item.reason,
        (item) => item.result,
        (item) => item.notes,
      ]);

      return statusMatches && searchMatches;
    });
  }, [state.calls, state.query, state.statusFilter]);

  const paginatedCalls = paginateItems(filteredCalls, state.page, state.pageSize);

  async function patchCall(id: string, changes: Partial<Call>) {
    if (!clinicId) {
      return undefined;
    }

    dispatch({ type: "set_busy_call", busyCallId: id });
    dispatch({ type: "set_error", error: null });

    try {
      const response = await fetch("/api/calls", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, clinicId, ...changes }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response, "Impossible de mettre a jour l'appel."));
      }

      const payload = (await response.json()) as { data: Call };
      dispatch({ type: "update_call", call: payload.data });

      if (changes.status === "resolved") {
        addActivity({
          title: "Voice call finished",
          description: `${payload.data.patient} a ete marque comme traite.`,
          kind: "voice-call-finished",
          tone: "success",
          actor: "Reception",
          relatedId: payload.data.id,
        });
      }

      if (changes.status === "escalated") {
        addActivity({
          title: "Voice call finished",
          description: `${payload.data.patient} demande une validation humaine.`,
          kind: "voice-call-finished",
          tone: "urgent",
          actor: "Reception",
          relatedId: payload.data.id,
        });
      }

      return payload.data;
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
      return undefined;
    } finally {
      dispatch({ type: "set_busy_call", busyCallId: null });
    }
  }

  async function deleteCall(id: string) {
    if (!clinicId) {
      return;
    }

    const deletedCall = state.calls.find((call) => call.id === id);

    dispatch({ type: "set_busy_call", busyCallId: id });
    dispatch({ type: "set_error", error: null });

    try {
      const response = await fetch(
        `/api/calls?id=${encodeURIComponent(id)}&clinicId=${encodeURIComponent(
          clinicId,
        )}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error(await readApiError(response, "Impossible de supprimer l'appel."));
      }

      dispatch({ type: "remove_call", id });
      addActivity({
        title: "Voice call finished",
        description: `${deletedCall?.patient ?? "Un appel"} a ete retire de la liste.`,
        kind: "voice-call-finished",
        tone: "warning",
        actor: "Reception",
        relatedId: id,
      });
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
    } finally {
      dispatch({ type: "set_busy_call", busyCallId: null });
    }
  }

  async function createAppointmentFromCall(call: Call) {
    if (!clinicId) {
      return;
    }

    dispatch({ type: "set_busy_call", busyCallId: call.id });
    dispatch({ type: "set_error", error: null });

    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient: call.patient,
          phone: call.phone,
          clinicId,
          date: addDays(call.date, 2),
          time: "09:00",
          durationMinutes: 30,
          reason: call.reason,
          doctor: "Dr. Martin",
          notes: `Cree depuis ${call.id}`,
          sourceCallId: call.id,
          status: "pending",
        }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response, "Impossible de creer le rendez-vous."));
      }

      const payload = (await response.json()) as { data: Appointment };
      const callResponse = await fetch("/api/calls", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: call.id,
          clinicId,
          status: "resolved",
          result: "Rendez-vous cree",
          appointmentId: payload.data.id,
        }),
      });

      if (!callResponse.ok) {
        throw new Error(await readApiError(callResponse, "Le rendez-vous est cree, mais l'appel n'a pas ete mis a jour."));
      }

      const callPayload = (await callResponse.json()) as { data: Call };
      dispatch({ type: "update_call", call: callPayload.data });
      addActivity({
        title: "Appointment created",
        description: `${call.patient} a maintenant un rendez-vous en attente.`,
        kind: "appointment-created",
        tone: "success",
        actor: "Reception",
        relatedId: payload.data.id,
      });
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
    } finally {
      dispatch({ type: "set_busy_call", busyCallId: null });
    }
  }

  return (
    <div className="mt-8 overflow-hidden rounded-lg bg-white shadow-sm">
      <div className="grid gap-4 border-b border-slate-200 p-6 lg:grid-cols-[1fr_220px_140px]">
        <input
          type="search"
          value={state.query}
          onChange={(event) => dispatch({ type: "set_query", query: event.target.value })}
          placeholder="Rechercher un patient, telephone, motif..."
          className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          aria-label="Rechercher un appel"
        />

        <select
          value={state.statusFilter}
          onChange={(event) =>
            dispatch({
              type: "set_status_filter",
              statusFilter: event.target.value as CallFilter,
            })
          }
          className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          aria-label="Filtrer les appels par statut"
        >
          {statusFilters.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>

        <select
          value={state.pageSize}
          onChange={(event) =>
            dispatch({ type: "set_page_size", pageSize: Number(event.target.value) })
          }
          className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          aria-label="Nombre d'appels par page"
        >
          <option value={5}>5 / page</option>
          <option value={10}>10 / page</option>
        </select>
      </div>

      {state.error && (
        <div className="border-b border-rose-200 bg-rose-50 px-6 py-3 text-sm font-medium text-rose-700">
          {state.error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="px-6 py-3 font-medium">Patient</th>
              <th className="px-6 py-3 font-medium">Date</th>
              <th className="px-6 py-3 font-medium">Duree</th>
              <th className="px-6 py-3 font-medium">Motif</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              <th className="px-6 py-3 font-medium">Confiance</th>
              <th className="px-6 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                  Chargement des appels...
                </td>
              </tr>
            ) : paginatedCalls.items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                  Aucun appel trouve.
                </td>
              </tr>
            ) : (
              paginatedCalls.items.map((call) => {
                const isBusy = state.busyCallId === call.id;

                return (
                  <tr key={call.id} className="border-b border-slate-100 last:border-none">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{call.patient}</div>
                      <div className="text-xs text-slate-500">{call.phone}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {formatDate(call.date)} a {call.time}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {formatDuration(call.durationSeconds)}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{call.reason}</td>
                    <td className="px-6 py-4">
                      <StatusBadge type="call" status={call.status} />
                    </td>
                    <td className="px-6 py-4 text-slate-600">{call.aiConfidence}%</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void patchCall(call.id, {
                              status: "resolved",
                              result: "Traite par le cabinet",
                            })
                          }
                          disabled={isBusy || call.status === "resolved"}
                          className="h-8 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Resolu
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void patchCall(call.id, {
                              status: "escalated",
                              result: "Escalade reception",
                              priority: "high",
                            })
                          }
                          disabled={isBusy || call.status === "escalated"}
                          className="h-8 rounded-md border border-indigo-200 px-3 text-xs font-semibold text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Escalader
                        </button>
                        <button
                          type="button"
                          onClick={() => void createAppointmentFromCall(call)}
                          disabled={isBusy || Boolean(call.appointmentId)}
                          className="h-8 rounded-md border border-blue-200 px-3 text-xs font-semibold text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          RDV
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteCall(call.id)}
                          disabled={isBusy}
                          className="h-8 rounded-md border border-rose-200 px-3 text-xs font-semibold text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={paginatedCalls.currentPage}
        totalPages={paginatedCalls.totalPages}
        totalItems={paginatedCalls.totalItems}
        pageSize={state.pageSize}
        onPageChange={(page) => dispatch({ type: "set_page", page })}
      />
    </div>
  );
}
