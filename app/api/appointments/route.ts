import { NextRequest, NextResponse } from "next/server";
import { createAppointment, hasAppointmentConflict } from "@/lib/appointments";
import { mockStore } from "@/lib/mockStore";
import type { Appointment, AppointmentStatus, NewAppointmentInput } from "@/types/domain";

const allowedStatuses: AppointmentStatus[] = ["confirmed", "pending", "cancelled"];

function wait() {
  return new Promise((resolve) => {
    setTimeout(resolve, 180);
  });
}

function getClinicId(request: NextRequest) {
  return request.nextUrl.searchParams.get("clinicId");
}

function cloneClinicAppointments(clinicId: string) {
  return mockStore.appointments
    .filter((appointment) => appointment.clinicId === clinicId)
    .map((appointment) => ({ ...appointment }));
}

function isValidAppointmentInput(input: Partial<NewAppointmentInput>) {
  return Boolean(
    input.patient &&
      input.phone &&
      input.clinicId &&
      input.date &&
      input.time &&
      input.durationMinutes &&
      input.reason &&
      input.doctor,
  );
}

export async function GET(request: NextRequest) {
  await wait();

  const clinicId = getClinicId(request);

  if (!clinicId) {
    return NextResponse.json({ error: "clinicId est requis." }, { status: 400 });
  }

  return NextResponse.json({ data: cloneClinicAppointments(clinicId) });
}

export async function POST(request: NextRequest) {
  await wait();

  const body = (await request.json()) as Partial<NewAppointmentInput>;

  if (!isValidAppointmentInput(body)) {
    return NextResponse.json({ error: "Donnees de rendez-vous incompletes." }, { status: 400 });
  }

  const input = {
    patient: body.patient ?? "",
    phone: body.phone ?? "",
    clinicId: body.clinicId ?? "",
    date: body.date ?? "",
    time: body.time ?? "",
    durationMinutes: Number(body.durationMinutes),
    reason: body.reason ?? "",
    doctor: body.doctor ?? "",
    notes: body.notes ?? "",
    sourceCallId: body.sourceCallId,
    status: body.status,
  } satisfies NewAppointmentInput;

  if (hasAppointmentConflict(mockStore.appointments, input)) {
    return NextResponse.json(
      { error: "Ce medecin a deja un rendez-vous a cette heure." },
      { status: 409 },
    );
  }

  const appointment = createAppointment(input);
  mockStore.appointments = [appointment, ...mockStore.appointments];

  return NextResponse.json({ data: appointment }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await wait();

  const body = (await request.json()) as Partial<Appointment> & { id?: string };
  const index = mockStore.appointments.findIndex(
    (appointment) =>
      appointment.id === body.id && appointment.clinicId === body.clinicId,
  );

  if (!body.id || !body.clinicId || index === -1) {
    return NextResponse.json({ error: "Rendez-vous introuvable." }, { status: 404 });
  }

  if (body.status && !allowedStatuses.includes(body.status)) {
    return NextResponse.json({ error: "Statut de rendez-vous invalide." }, { status: 400 });
  }

  const updatedAppointment = {
    ...mockStore.appointments[index],
    ...body,
    id: mockStore.appointments[index].id,
    clinicId: mockStore.appointments[index].clinicId,
  };

  if (
    updatedAppointment.status !== "cancelled" &&
    hasAppointmentConflict(
      mockStore.appointments,
      updatedAppointment,
      updatedAppointment.id,
    )
  ) {
    return NextResponse.json(
      { error: "Ce medecin a deja un rendez-vous a cette heure." },
      { status: 409 },
    );
  }

  mockStore.appointments[index] = updatedAppointment;

  return NextResponse.json({ data: { ...mockStore.appointments[index] } });
}

export async function DELETE(request: NextRequest) {
  await wait();

  const id = request.nextUrl.searchParams.get("id");
  const clinicId = getClinicId(request);
  const existingCount = mockStore.appointments.length;

  mockStore.appointments = mockStore.appointments.filter(
    (appointment) => appointment.id !== id || appointment.clinicId !== clinicId,
  );

  if (!id || !clinicId || mockStore.appointments.length === existingCount) {
    return NextResponse.json({ error: "Rendez-vous introuvable." }, { status: 404 });
  }

  return NextResponse.json({ data: cloneClinicAppointments(clinicId) });
}
