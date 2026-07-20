import type { AppointmentStatus, CallStatus } from "@/types/domain";

export const callStatusLabels: Record<CallStatus, string> = {
  resolved: "Resolue",
  pending: "A traiter",
  missed: "Manquee",
  escalated: "Escaladee",
};

export const appointmentStatusLabels: Record<AppointmentStatus, string> = {
  confirmed: "Confirme",
  pending: "En attente",
  cancelled: "Annule",
};

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

export function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes === 0) {
    return `${seconds}s`;
  }

  return `${minutes}min ${seconds.toString().padStart(2, "0")}s`;
}
