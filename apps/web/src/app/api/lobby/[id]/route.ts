import { NextResponse } from "next/server";
import type { LobbyStatusResponse } from "@kobi/shared";
import { joinRoom } from "@/lib/join";
import { z } from "zod";
import { addLobbyMessage, getRequestForGuest, isExpired, issuePass, markJoined } from "@/lib/lobby";
import { findRoomById } from "@/lib/workspaces";

/** Misafir: bekleme salonu isteğimin durumu. Kabul edildiyse toplantı jetonu ve geçiş döner. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const secret = new URL(req.url).searchParams.get("s") ?? "";
  const r = await getRequestForGuest(id, secret);
  if (!r) return NextResponse.json({ status: "expired" } satisfies LobbyStatusResponse, { status: 404 });
  if (r.status === "denied") return NextResponse.json({ status: "denied" } satisfies LobbyStatusResponse);
  if (r.status === "joined" || (r.status === "pending" && isExpired(r.createdAt))) return NextResponse.json({ status: "expired" } satisfies LobbyStatusResponse);
  if (r.status === "pending") return NextResponse.json({ status: "pending", messages: r.messages } satisfies LobbyStatusResponse);

  // Kabul edildi
  const found = await findRoomById(r.roomId);
  const result = await joinRoom({ found, displayName: r.name, admitted: true });
  if (!result.ok) return NextResponse.json(result.data, { status: result.status });
  await markJoined(r.id);
  const pass = await issuePass(r.roomId, r.name);
  return NextResponse.json({ status: "admitted", join: result.data, pass } satisfies LobbyStatusResponse);
}

const Reply = z.object({ text: z.string().min(1).max(500) });

/** Misafir: moderatörün sorusuna yanıt yazar (girmeden önce) */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const secret = new URL(req.url).searchParams.get("s") ?? "";
  const r = await getRequestForGuest(id, secret);
  if (!r || r.status !== "pending" || isExpired(r.createdAt)) return NextResponse.json({ error: "İstek bulunamadı" }, { status: 404 });
  const parsed = Reply.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const ok = await addLobbyMessage(r.roomId, r.id, "guest", parsed.data.text);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Mesaj gönderilemedi" }, { status: 400 });
}
