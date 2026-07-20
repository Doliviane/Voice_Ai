import { NextRequest, NextResponse } from "next/server";
import { mockStore, toPublicUser } from "@/lib/mockStore";
import type { UserProfile } from "@/types/domain";

function wait() {
  return new Promise((resolve) => {
    setTimeout(resolve, 140);
  });
}

export async function GET(request: NextRequest) {
  await wait();

  const userId = request.nextUrl.searchParams.get("userId");
  const user = mockStore.users.find((item) => item.id === userId);

  if (!userId || !user) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }

  return NextResponse.json({ data: toPublicUser(user) });
}

export async function PATCH(request: NextRequest) {
  await wait();

  const body = (await request.json()) as Partial<UserProfile> & { userId?: string };
  const index = mockStore.users.findIndex((item) => item.id === body.userId);

  if (!body.userId || index === -1) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }

  mockStore.users[index] = {
    ...mockStore.users[index],
    name: body.name ?? mockStore.users[index].name,
    email: body.email ?? mockStore.users[index].email,
    phone: body.phone ?? mockStore.users[index].phone,
    avatarUrl: body.avatarUrl ?? mockStore.users[index].avatarUrl,
    role: body.role ?? mockStore.users[index].role,
    clinicName: body.clinicName ?? mockStore.users[index].clinicName,
    language: body.language ?? mockStore.users[index].language,
    timezone: body.timezone ?? mockStore.users[index].timezone,
    notificationsEnabled:
      body.notificationsEnabled ?? mockStore.users[index].notificationsEnabled,
    aiDigestEnabled: body.aiDigestEnabled ?? mockStore.users[index].aiDigestEnabled,
    lastLoginAt: body.lastLoginAt ?? mockStore.users[index].lastLoginAt,
    sessionDevice: body.sessionDevice ?? mockStore.users[index].sessionDevice,
  };

  return NextResponse.json({ data: toPublicUser(mockStore.users[index]) });
}
