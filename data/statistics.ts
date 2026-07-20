import { initialAppointments, initialCalls } from "@/data/mockData";

const todaysCalls = initialCalls.filter((call) => call.date === "2026-07-19");
const resolvedCalls = initialCalls.filter((call) => call.status === "resolved");
const missedCalls = todaysCalls.filter((call) => call.status === "missed");
const confirmedAppointments = initialAppointments.filter(
  (appointment) => appointment.status === "confirmed",
);

export const statistics = {
  callsToday: todaysCalls.length,
  confirmedAppointments: confirmedAppointments.length,
  missedCalls: missedCalls.length,
  aiSuccessRate: Math.round((resolvedCalls.length / initialCalls.length) * 100),
};
