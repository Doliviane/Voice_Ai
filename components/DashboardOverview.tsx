"use client";

import { useEffect, useMemo, useState } from "react";
import ActivityFeed from "@/components/ActivityFeed";
import { useAuth } from "@/components/AuthProvider";
import StatCard from "@/components/StatCard";
import { formatDate, formatDuration } from "@/lib/formatters";
import type { Appointment, Call } from "@/types/domain";

async function readApiError(response: Response, fallback: string) {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? fallback;
  } catch {
    return fallback;
  }
}

export default function DashboardOverview() {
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

    async function loadDashboardData() {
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

    void loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, [clinicId]);

  const stats = useMemo(() => {
    const todaysCalls = calls.filter((call) => call.date === "2026-07-19");
    const resolvedCalls = calls.filter((call) => call.status === "resolved");
    const missedCalls = todaysCalls.filter((call) => call.status === "missed");
    const confirmedAppointments = appointments.filter(
      (appointment) => appointment.status === "confirmed",
    );
    const pendingAppointments = appointments.filter(
      (appointment) => appointment.status === "pending",
    );

    return {
      callsToday: todaysCalls.length,
      confirmedAppointments: confirmedAppointments.length,
      missedCalls: missedCalls.length,
      pendingAppointments: pendingAppointments.length,
      aiSuccessRate:
        calls.length === 0 ? 0 : Math.round((resolvedCalls.length / calls.length) * 100),
    };
  }, [appointments, calls]);

  const recentCalls = calls.slice(0, 5);

  return (
    <section className="p-8">
      <h1 className="text-4xl font-bold text-slate-900">
        Tableau de bord
      </h1>

      <p className="text-slate-500 mt-2">
        Vue d&apos;ensemble de {session?.clinic.name}
      </p>

      {error && (
        <div className="mt-6 rounded-md bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 mt-8 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Appels aujourd'hui" value={loading ? "..." : String(stats.callsToday)} />
        <StatCard
          title="RDV confirmes"
          value={loading ? "..." : String(stats.confirmedAppointments)}
          description={`${stats.pendingAppointments} en attente`}
        />
        <StatCard title="Appels manques" value={loading ? "..." : String(stats.missedCalls)} />
        <StatCard title="Taux IA" value={loading ? "..." : `${stats.aiSuccessRate}%`} />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="overflow-hidden rounded-lg bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-xl font-semibold text-slate-900">Appels recents</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="px-6 py-3 font-medium">Patient</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Duree</th>
                  <th className="px-6 py-3 font-medium">Motif</th>
                  <th className="px-6 py-3 font-medium">Resultat</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                      Chargement des appels...
                    </td>
                  </tr>
                ) : recentCalls.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                      Aucun appel pour ce cabinet.
                    </td>
                  </tr>
                ) : (
                  recentCalls.map((call) => (
                    <tr key={call.id} className="border-b border-slate-100 last:border-none">
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {call.patient}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {formatDate(call.date)} a {call.time}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {formatDuration(call.durationSeconds)}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{call.reason}</td>
                      <td className="px-6 py-4 text-slate-600">{call.result}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <ActivityFeed />
      </div>
    </section>
  );
}
