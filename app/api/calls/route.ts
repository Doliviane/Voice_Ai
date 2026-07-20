import { NextRequest, NextResponse } from "next/server";
import { mockStore } from "@/lib/mockStore";
import type { Call, CallStatus } from "@/types/domain";

const allowedStatuses: CallStatus[] = ["resolved", "pending", "missed", "escalated"];

function wait() {
  return new Promise((resolve) => {
    setTimeout(resolve, 180);
  });
}

function getClinicId(request: NextRequest) {
  return request.nextUrl.searchParams.get("clinicId");
}

function cloneClinicCalls(clinicId: string) {
  return mockStore.calls
    .filter((call) => call.clinicId === clinicId)
    .map((call) => ({ ...call }));
}

export async function GET(request: NextRequest) {
  await wait();

  const clinicId = getClinicId(request);

  if (!clinicId) {
    return NextResponse.json({ error: "clinicId est requis." }, { status: 400 });
  }

  return NextResponse.json({ data: cloneClinicCalls(clinicId) });
}

export async function PATCH(request: NextRequest) {
  await wait();

  const body = (await request.json()) as Partial<Call> & { id?: string };
  const index = mockStore.calls.findIndex(
    (call) => call.id === body.id && call.clinicId === body.clinicId,
  );

  if (!body.id || !body.clinicId || index === -1) {
    return NextResponse.json({ error: "Appel introuvable." }, { status: 404 });
  }

  if (body.status && !allowedStatuses.includes(body.status)) {
    return NextResponse.json({ error: "Statut d'appel invalide." }, { status: 400 });
  }

  mockStore.calls[index] = {
    ...mockStore.calls[index],
    status: body.status ?? mockStore.calls[index].status,
    result: body.result ?? mockStore.calls[index].result,
    notes: body.notes ?? mockStore.calls[index].notes,
    appointmentId: body.appointmentId ?? mockStore.calls[index].appointmentId,
    priority: body.priority ?? mockStore.calls[index].priority,
  };

  return NextResponse.json({ data: { ...mockStore.calls[index] } });
}

export async function DELETE(request: NextRequest) {
  await wait();

  const id = request.nextUrl.searchParams.get("id");
  const clinicId = getClinicId(request);
  const existingCount = mockStore.calls.length;

  mockStore.calls = mockStore.calls.filter(
    (call) => call.id !== id || call.clinicId !== clinicId,
  );

  if (!id || !clinicId || mockStore.calls.length === existingCount) {
    return NextResponse.json({ error: "Appel introuvable." }, { status: 404 });
  }

  return NextResponse.json({ data: cloneClinicCalls(clinicId) });
}
