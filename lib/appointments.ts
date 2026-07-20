import type { Appointment, NewAppointmentInput } from "@/types/domain";

export function hasAppointmentConflict(
  appointments: Appointment[],
  candidate: Pick<Appointment, "clinicId" | "date" | "time" | "doctor">,
  ignoredAppointmentId?: string,
) {
  return appointments.some((appointment) => {
    return (
      appointment.id !== ignoredAppointmentId &&
      appointment.clinicId === candidate.clinicId &&
      appointment.status !== "cancelled" &&
      appointment.date === candidate.date &&
      appointment.time === candidate.time &&
      appointment.doctor === candidate.doctor
    );
  });
}

export function createAppointment(
  input: NewAppointmentInput,
  id = `apt-${Date.now()}`,
): Appointment {
  return {
    id,
    clinicId: input.clinicId,
    patient: input.patient,
    phone: input.phone,
    date: input.date,
    time: input.time,
    durationMinutes: input.durationMinutes,
    reason: input.reason,
    doctor: input.doctor,
    status: input.status ?? "pending",
    notes: input.notes,
    sourceCallId: input.sourceCallId,
  };
}
