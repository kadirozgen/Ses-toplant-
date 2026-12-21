import { NextResponse } from "next/server";
import { devOutbox, devOutboxEnabled } from "@/lib/mail";

// Yalnız geliştirme/test: SMTP yokken biriken e-postaları gösterir. Üretimde kapalı.
export async function GET(req: Request) {
  if (!devOutboxEnabled()) return new NextResponse(null, { status: 404 });
  const to = new URL(req.url).searchParams.get("to");
  return NextResponse.json(devOutbox().filter((m) => !to || m.to === to));
}
