import { NextRequest, NextResponse } from "next/server";
import { mockStore } from "@/lib/mockStore";

function wait() {
  return new Promise((resolve) => {
    setTimeout(resolve, 160);
  });
}

export async function POST(request: NextRequest) {
  await wait();

  const body = (await request.json()) as {
    userId?: string;
    currentPassword?: string;
    newPassword?: string;
  };

  const index = mockStore.users.findIndex((user) => user.id === body.userId);

  if (!body.userId || index === -1) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }

  if (!body.currentPassword || !body.newPassword) {
    return NextResponse.json(
      { error: "Ancien et nouveau mot de passe requis." },
      { status: 400 },
    );
  }

  if (mockStore.users[index].password !== body.currentPassword) {
    return NextResponse.json(
      { error: "Ancien mot de passe incorrect." },
      { status: 401 },
    );
  }

  if (body.newPassword.length < 6) {
    return NextResponse.json(
      { error: "Le nouveau mot de passe doit contenir au moins 6 caracteres." },
      { status: 400 },
    );
  }

  mockStore.users[index] = {
    ...mockStore.users[index],
    password: body.newPassword,
  };

  return NextResponse.json({ data: { updated: true } });
}
