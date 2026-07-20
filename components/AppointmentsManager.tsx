"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useReducer, useState } from "react";
import { useActivity } from "@/components/ActivityProvider";
import { useAuth } from "@/components/AuthProvider";
import { hasAppointmentConflict } from "@/lib/appointments";
import { formatDate } from "@/lib/formatters";
import { matchesQuery, paginateItems } from "@/lib/list";
import type { Appointment, AppointmentStatus, NewAppointmentInput } from "@/types/domain";
import Pagination from "@/components/Pagination";
import StatusBadge from "@/components/StatusBadge";

type AppointmentFilter = AppointmentStatus | "all";

type AppointmentForm = NewAppointmentInput;

type AppointmentsState = {
  appointments: Appointment[];
  loading: boolean;
  error: string | null;
  query: string;
  statusFilter: AppointmentFilter;
  page: number;
  pageSize: number;
  busyAppointmentId: string | null;
  submitting: boolean;
};

type AppointmentsAction =
  | { type: "load_start" }
  | { type: "load_success"; appointments: Appointment[] }
  | { type: "set_error"; error: string | null }
  | { type: "set_query"; query: string }
  | { type: "set_status_filter"; statusFilter: AppointmentFilter }
  | { type: "set_page"; page: number }
  | { type: "set_page_size"; pageSize: number }
  | { type: "set_busy_appointment"; busyAppointmentId: string | null }
  | { type: "set_submitting"; submitting: boolean }
  | { type: "add_appointment"; appointment: Appointment }
  | { type: "update_appointment"; appointment: Appointment }
  | { type: "remove_appointment"; id: string };

const initialState: AppointmentsState = {
  appointments: [],
  loading: true,
  error: null,
  query: "",
  statusFilter: "all",
  page: 1,
  pageSize: 5,
  busyAppointmentId: null,
  submitting: false,
};

const initialForm: AppointmentForm = {
  clinicId: "",
  patient: "",
  phone: "",
  date: "2026-07-24",
  time: "09:00",
  durationMinutes: 30,
  reason: "Consultation",
  doctor: "Dr. Martin",
  notes: "",
};

const statusFilters: Array<{ value: AppointmentFilter; label: string }> = [
  { value: "all", label: "Tous les statuts" },
  { value: "confirmed", label: "Confirmes" },
  { value: "pending", label: "En attente" },
  { value: "cancelled", label: "Annules" },
];

function appointmentsReducer(
  state: AppointmentsState,
  action: AppointmentsAction,
): AppointmentsState {
  switch (action.type) {
    case "load_start":
      return { ...state, loading: true, error: null };
    case "load_success":
      return {
        ...state,
        appointments: action.appointments,
        loading: false,
        error: null,
      };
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
    case "set_busy_appointment":
      return { ...state, busyAppointmentId: action.busyAppointmentId };
    case "set_submitting":
      return { ...state, submitting: action.submitting };
    case "add_appointment":
      return {
        ...state,
        appointments: [action.appointment, ...state.appointments],
        page: 1,
      };
    case "update_appointment":
      return {
        ...state,
        appointments: state.appointments.map((appointment) =>
          appointment.id === action.appointment.id ? action.appointment : appointment,
        ),
      };
    case "remove_appointment":
      return {
        ...state,
        appointments: state.appointments.filter(
          (appointment) => appointment.id !== action.id,
        ),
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

export default function AppointmentsManager() {
  const [state, dispatch] = useReducer(appointmentsReducer, initialState);
  const [form, setForm] = useState<AppointmentForm>(initialForm);
  const { addActivity } = useActivity();
  const { session } = useAuth();
  const clinicId = session?.clinic.id;

  useEffect(() => {
    let isMounted = true;
    const activeClinicId = clinicId ?? "";

    if (!activeClinicId) {
      dispatch({ type: "load_success", appointments: [] });
      return;
    }

    async function loadAppointments() {
      dispatch({ type: "load_start" });

      try {
        const response = await fetch(
          `/api/appointments?clinicId=${encodeURIComponent(activeClinicId)}`,
        );

        if (!response.ok) {
          throw new Error(
            await readApiError(response, "Impossible de charger les rendez-vous."),
          );
        }

        const payload = (await response.json()) as { data: Appointment[] };

        if (isMounted) {
          dispatch({ type: "load_success", appointments: payload.data });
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

    void loadAppointments();

    return () => {
      isMounted = false;
    };
  }, [clinicId]);

  const filteredAppointments = useMemo(() => {
    return state.appointments.filter((appointment) => {
      const statusMatches =
        state.statusFilter === "all" || appointment.status === state.statusFilter;
      const searchMatches = matchesQuery(appointment, state.query, [
        (item) => item.patient,
        (item) => item.phone,
        (item) => item.reason,
        (item) => item.doctor,
        (item) => item.notes,
      ]);

      return statusMatches && searchMatches;
    });
  }, [state.appointments, state.query, state.statusFilter]);

  const paginatedAppointments = paginateItems(
    filteredAppointments,
    state.page,
    state.pageSize,
  );

  const formHasConflict = hasAppointmentConflict(state.appointments, {
    clinicId: clinicId ?? "",
    date: form.date,
    time: form.time,
    doctor: form.doctor,
  });

  async function submitAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch({ type: "set_error", error: null });

    if (!form.patient.trim() || !form.phone.trim() || !form.reason.trim()) {
      dispatch({ type: "set_error", error: "Patient, telephone et motif sont requis." });
      return;
    }

    if (formHasConflict) {
      dispatch({
        type: "set_error",
        error: "Ce medecin a deja un rendez-vous a cette heure.",
      });
      return;
    }

    dispatch({ type: "set_submitting", submitting: true });

    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, clinicId }),
      });

      if (!response.ok) {
        throw new Error(
          await readApiError(response, "Impossible de creer le rendez-vous."),
        );
      }

      const payload = (await response.json()) as { data: Appointment };
      dispatch({ type: "add_appointment", appointment: payload.data });
      addActivity({
        title: "Appointment created",
        description: `${payload.data.patient} est planifie avec ${payload.data.doctor}.`,
        kind: "appointment-created",
        tone: "success",
        actor: "Reception",
        relatedId: payload.data.id,
      });
      setForm({ ...initialForm, clinicId: clinicId ?? "" });
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
    } finally {
      dispatch({ type: "set_submitting", submitting: false });
    }
  }

  async function patchAppointment(id: string, changes: Partial<Appointment>) {
    if (!clinicId) {
      return;
    }

    dispatch({ type: "set_busy_appointment", busyAppointmentId: id });
    dispatch({ type: "set_error", error: null });

    try {
      const response = await fetch("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, clinicId, ...changes }),
      });

      if (!response.ok) {
        throw new Error(
          await readApiError(response, "Impossible de mettre a jour le rendez-vous."),
        );
      }

      const payload = (await response.json()) as { data: Appointment };
      dispatch({ type: "update_appointment", appointment: payload.data });

      if (changes.date || changes.time) {
        addActivity({
          title: "Appointment created",
          description: `${payload.data.patient} est maintenant prevu le ${payload.data.date} a ${payload.data.time}.`,
          kind: "appointment-created",
          tone: "warning",
          actor: "Reception",
          relatedId: payload.data.id,
        });
      } else if (changes.status === "confirmed") {
        addActivity({
          title: "Appointment created",
          description: `${payload.data.patient} a ete confirme avec ${payload.data.doctor}.`,
          kind: "appointment-created",
          tone: "success",
          actor: "Reception",
          relatedId: payload.data.id,
        });
      } else if (changes.status === "cancelled") {
        addActivity({
          title: "Appointment created",
          description: `${payload.data.patient} a ete annule dans le planning.`,
          kind: "appointment-created",
          tone: "warning",
          actor: "Reception",
          relatedId: payload.data.id,
        });
      }
    } catch (error) {
      dispatch({
        type: "set_error",
        error: error instanceof Error ? error.message : "Erreur inconnue.",
      });
    } finally {
      dispatch({ type: "set_busy_appointment", busyAppointmentId: null });
    }
  }

  async function deleteAppointment(id: string) {
    if (!clinicId) {
      return;
    }

    const deletedAppointment = state.appointments.find(
      (appointment) => appointment.id === id,
    );

    dispatch({ type: "set_busy_appointment", busyAppointmentId: id });
    dispatch({ type: "set_error", error: null });

    try {
      const response = await fetch(
        `/api/appointments?id=${encodeURIComponent(
          id,
        )}&clinicId=${encodeURIComponent(clinicId)}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error(
          await readApiError(response, "Impossible de supprimer le rendez-vous."),
        );
      }

      dispatch({ type: "remove_appointment", id });
      addActivity({
        title: "Appointment created",
        description: `${
          deletedAppointment?.patient ?? "Un rendez-vous"
        } a ete retire du planning.`,
        kind: "appointment-created",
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
      dispatch({ type: "set_busy_appointment", busyAppointmentId: null });
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <form
        onSubmit={(event) => void submitAppointment(event)}
        className="rounded-lg bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <input
            value={form.patient}
            onChange={(event) => setForm({ ...form, patient: event.target.value })}
            placeholder="Patient"
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Nom du patient"
          />
          <input
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            placeholder="Telephone"
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Telephone du patient"
          />
          <input
            type="date"
            value={form.date}
            onChange={(event) => setForm({ ...form, date: event.target.value })}
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Date du rendez-vous"
          />
          <input
            type="time"
            value={form.time}
            onChange={(event) => setForm({ ...form, time: event.target.value })}
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Heure du rendez-vous"
          />
          <select
            value={form.doctor}
            onChange={(event) => setForm({ ...form, doctor: event.target.value })}
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Medecin"
          >
            <option>Dr. Martin</option>
            <option>Dr. Bernard</option>
            <option>Dr. Keller</option>
          </select>
          <input
            type="number"
            min={10}
            step={5}
            value={form.durationMinutes}
            onChange={(event) =>
              setForm({ ...form, durationMinutes: Number(event.target.value) })
            }
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Duree du rendez-vous en minutes"
          />
          <input
            value={form.reason}
            onChange={(event) => setForm({ ...form, reason: event.target.value })}
            placeholder="Motif"
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Motif du rendez-vous"
          />
          <button
            type="submit"
            disabled={state.submitting || formHasConflict}
            className="h-11 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Ajouter
          </button>
        </div>

        {formHasConflict && (
          <p className="mt-3 text-sm font-medium text-amber-700">
            Creneau deja occupe pour ce medecin.
          </p>
        )}
      </form>

      <div className="overflow-hidden rounded-lg bg-white shadow-sm">
        <div className="grid gap-4 border-b border-slate-200 p-6 lg:grid-cols-[1fr_220px_140px]">
          <input
            type="search"
            value={state.query}
            onChange={(event) => dispatch({ type: "set_query", query: event.target.value })}
            placeholder="Rechercher un patient, telephone, medecin..."
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Rechercher un rendez-vous"
          />

          <select
            value={state.statusFilter}
            onChange={(event) =>
              dispatch({
                type: "set_status_filter",
                statusFilter: event.target.value as AppointmentFilter,
              })
            }
            className="h-11 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            aria-label="Filtrer les rendez-vous par statut"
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
            aria-label="Nombre de rendez-vous par page"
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
                <th className="px-6 py-3 font-medium">Medecin</th>
                <th className="px-6 py-3 font-medium">Motif</th>
                <th className="px-6 py-3 font-medium">Statut</th>
                <th className="px-6 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    Chargement des rendez-vous...
                  </td>
                </tr>
              ) : paginatedAppointments.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    Aucun rendez-vous trouve.
                  </td>
                </tr>
              ) : (
                paginatedAppointments.items.map((appointment) => {
                  const isBusy = state.busyAppointmentId === appointment.id;

                  return (
                    <tr
                      key={appointment.id}
                      className="border-b border-slate-100 last:border-none"
                    >
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">
                          {appointment.patient}
                        </div>
                        <div className="text-xs text-slate-500">{appointment.phone}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {formatDate(appointment.date)} a {appointment.time}
                        <div className="text-xs text-slate-500">
                          {appointment.durationMinutes} minutes
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{appointment.doctor}</td>
                      <td className="px-6 py-4 text-slate-600">{appointment.reason}</td>
                      <td className="px-6 py-4">
                        <StatusBadge type="appointment" status={appointment.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void patchAppointment(appointment.id, {
                                status: "confirmed",
                              })
                            }
                            disabled={isBusy || appointment.status === "confirmed"}
                            className="h-8 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void patchAppointment(appointment.id, {
                                date: addDays(appointment.date, 1),
                                status: "pending",
                              })
                            }
                            disabled={isBusy || appointment.status === "cancelled"}
                            className="h-8 rounded-md border border-blue-200 px-3 text-xs font-semibold text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Reporter
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void patchAppointment(appointment.id, {
                                status: "cancelled",
                              })
                            }
                            disabled={isBusy || appointment.status === "cancelled"}
                            className="h-8 rounded-md border border-amber-200 px-3 text-xs font-semibold text-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteAppointment(appointment.id)}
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
          currentPage={paginatedAppointments.currentPage}
          totalPages={paginatedAppointments.totalPages}
          totalItems={paginatedAppointments.totalItems}
          pageSize={state.pageSize}
          onPageChange={(page) => dispatch({ type: "set_page", page })}
        />
      </div>
    </div>
  );
}
