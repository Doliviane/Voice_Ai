"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { Appointment, Call } from "@/types/domain";

async function readApiError(response: Response, fallback: string) {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? fallback;
  } catch {
    return fallback;
  }
}

const weekDays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];

export default function StatisticsOverview() {
  const { session } = useAuth();
  const [calls, setCalls] = useState<Call[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const clinicId = session?.clinic.id;

  useEffect(() => {
    let isMounted = true;
    const activeClinicId = clinicId ?? "";

    if (!activeClinicId) {
      return;
    }

    async function loadStats() {
      setLoading(true);
      setError(null);

      try {
        const [callsResponse, appointmentsResponse] = await Promise.all([
          fetch(`/api/calls?clinicId=${encodeURIComponent(activeClinicId)}`),
          fetch(`/api/appointments?clinicId=${encodeURIComponent(activeClinicId)}`),
        ]);

        if (!callsResponse.ok) {
          throw new Error(await readApiError(callsResponse, "Impossible de charger les appels."));
        }

        if (!appointmentsResponse.ok) {
          throw new Error(
            await readApiError(appointmentsResponse, "Impossible de charger les rendez-vous."),
          );
        }

        const callsPayload = (await callsResponse.json()) as { data: Call[] };
        const appointmentsPayload = (await appointmentsResponse.json()) as {
          data: Appointment[];
        };

        if (isMounted) {
          setCalls(callsPayload.data);
          setAppointments(appointmentsPayload.data);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(
            requestError instanceof Error ? requestError.message : "Erreur inconnue.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadStats();

    return () => {
      isMounted = false;
    };
  }, [clinicId]);

  const stats = useMemo(() => {
    const resolvedCalls = calls.filter((call) => call.status === "resolved");
    const missedCalls = calls.filter((call) => call.status === "missed");
    const confirmedAppointments = appointments.filter(
      (appointment) => appointment.status === "confirmed",
    );

    return {
      callsThisWeek: calls.length,
      confirmedAppointments: confirmedAppointments.length,
      missedCalls: missedCalls.length,
      aiSuccessRate:
        calls.length === 0 ? 0 : Math.round((resolvedCalls.length / calls.length) * 100),
    };
  }, [appointments, calls]);

  return (
    <section className="p-8">
      <h1 className="text-4xl font-bold text-slate-900">Statistiques</h1>

      <p className="mt-2 text-slate-500">
        Performance de l&apos;assistant IA pour {session?.clinic.name}
      </p>

      {error && (
        <div className="mt-6 rounded-md bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <p className="text-slate-500">Appels cette semaine</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : stats.callsThisWeek}
          </h2>
        </div>
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <p className="text-slate-500">RDV confirmes</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : stats.confirmedAppointments}
          </h2>
        </div>
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <p className="text-slate-500">Appels manques</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : stats.missedCalls}
          </h2>
        </div>
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <p className="text-slate-500">Taux IA</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "..." : `${stats.aiSuccessRate}%`}
          </h2>
        </div>
      </div>

      <div className="mt-8 rounded-lg bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900">Vue semaine</h2>

        <div className="mt-6 space-y-4">
          {weekDays.map((day, index) => {
            const width = Math.max(18, Math.min(96, stats.callsThisWeek * 10 + index * 8));

            return (
              <div key={day}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <p className="font-medium text-slate-700">{day}</p>
                  <span className="text-slate-500">{Math.round(width)}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-200">
                  <div
                    className="h-3 rounded-full bg-blue-700"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
