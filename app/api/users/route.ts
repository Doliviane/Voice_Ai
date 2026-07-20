import { NextRequest, NextResponse } from "next/server";
import { mockStore, toPublicUser } from "@/lib/mockStore";
import type { UserAccount, UserRole } from "@/types/domain";

const allowedRoles: UserRole[] = ["admin", "reception", "manager"];

function wait() {
  return new Promise((resolve) => {
    setTimeout(resolve, 180);
  });
}

export async function GET(request: NextRequest) {
  await wait();

  const clinicId = request.nextUrl.searchParams.get("clinicId");

  if (!clinicId) {
    return NextResponse.json({ error: "clinicId est requis." }, { status: 400 });
  }

  return NextResponse.json({
    data: mockStore.users
      .filter((user) => user.clinicId === clinicId)
      .map((user) => toPublicUser(user)),
  });
}

export async function POST(request: NextRequest) {
  await wait();

  const body = (await request.json()) as Partial<UserAccount>;

  if (
    !body.clinicId ||
    !body.name ||
    !body.email ||
    !body.password ||
    !body.role ||
    !allowedRoles.includes(body.role)
  ) {
    return NextResponse.json({ error: "Donnees utilisateur incompletes." }, { status: 400 });
  }

  const clinic = mockStore.clinics.find((item) => item.id === body.clinicId);

  if (!clinic) {
    return NextResponse.json({ error: "Cabinet introuvable." }, { status: 404 });
  }

  const emailAlreadyExists = mockStore.users.some(
    (user) => user.email.toLowerCase() === body.email?.toLowerCase(),
  );

  if (emailAlreadyExists) {
    return NextResponse.json({ error: "Cet email existe deja." }, { status: 409 });
  }

  const user: UserAccount = {
    id: `user-${Date.now()}`,
    clinicId: body.clinicId,
    enterpriseId: clinic.enterpriseId,
    enterpriseName: clinic.enterpriseName,
    name: body.name,
    email: body.email,
    password: body.password,
    phone: body.phone ?? "",
    role: body.role,
    clinicName: clinic.name,
    language: body.language ?? "fr",
    timezone: body.timezone ?? "Europe/Berlin",
    notificationsEnabled: true,
    aiDigestEnabled: true,
    lastLoginAt: new Date().toISOString(),
    sessionDevice: "Invitation demo",
  };

  mockStore.users = [user, ...mockStore.users];

  return NextResponse.json({ data: toPublicUser(user) }, { status: 201 });
}
