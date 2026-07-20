import { NextRequest, NextResponse } from "next/server";
import { mockStore } from "@/lib/mockStore";

function wait() {
  return new Promise((resolve) => {
    setTimeout(resolve, 140);
  });
}

export async function GET(request: NextRequest) {
  await wait();

  const clinicId = request.nextUrl.searchParams.get("clinicId");

  if (!clinicId) {
    return NextResponse.json({ error: "clinicId est requis." }, { status: 400 });
  }

  return NextResponse.json({
    data: mockStore.activities
      .filter((activity) => activity.clinicId === clinicId)
      .map((activity) => ({ ...activity })),
  });
}
