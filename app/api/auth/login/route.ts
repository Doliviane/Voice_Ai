import { NextRequest, NextResponse } from "next/server";
import { createSession, mockStore } from "@/lib/mockStore";

function wait() {
  return new Promise((resolve) => {
    setTimeout(resolve, 220);
  });
}

export async function POST(request: NextRequest) {
  await wait();

  const body = (await request.json()) as {
    email?: string;
    password?: string;
    enterpriseIdentifier?: string;
  };

  const email = body.email?.trim().toLowerCase();
  const password = body.password ?? "";
  const enterpriseIdentifier = body.enterpriseIdentifier?.trim().toLowerCase();

  if (!enterpriseIdentifier) {
    return NextResponse.json(
      { error: "Entreprise ID ou nom du cabinet requis." },
      { status: 400 },
    );
  }

  const clinic = mockStore.clinics.find((item) => {
    const identifiers = [
      item.id,
      item.name,
      item.enterpriseId,
      item.enterpriseName,
    ].map((value) => value.toLowerCase());

    return identifiers.includes(enterpriseIdentifier);
  });

  if (!clinic) {
    return NextResponse.json(
      { error: "Entreprise ou cabinet introuvable." },
      { status: 404 },
    );
  }

  const user = mockStore.users.find(
    (item) =>
      item.clinicId === clinic.id &&
      item.email.toLowerCase() === email &&
      item.password === password,
  );

  if (!user) {
    return NextResponse.json(
      { error: "Email, mot de passe ou entreprise incorrect." },
      { status: 401 },
    );
  }

  user.lastLoginAt = new Date().toISOString();
  mockStore.activities = [
    {
      id: `act-login-${Date.now()}`,
      clinicId: user.clinicId,
      title: "User logged in",
      description: `${user.name} vient de se connecter a AssistoSolution.`,
      kind: "user-logged-in",
      tone: "info",
      actor: "Systeme",
      occurredAt: user.lastLoginAt,
      relatedId: user.id,
    },
    ...mockStore.activities,
  ];

  return NextResponse.json({ data: createSession(user) });
}
