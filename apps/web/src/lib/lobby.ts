import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { DataPacket_Kind } from "livekit-server-sdk";
import { LOBBY_MESSAGE_MAX, LOBBY_MESSAGES_LIMIT, type LobbyMessage } from "@kobi/shared";
import { db, schema } from "./db";
import { newId } from "./ids";
import { livekitRoomName, roomService } from "./livekit";

export const LOBBY_TOPIC = "lobby";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const REQUEST_TTL_MS = 30 * 60_000;

/** Misafirin elindeki geçişlerden biri bu oda için geçerli mi */
export async function hasValidPass(roomId: string, passes: string[] | undefined) {
  const hashes = (passes ?? []).filter((p) => typeof p === "string" && p.length >= 20 && p.length <= 100).slice(0, 30).map(hash);
  if (!hashes.length) return false;
  const [row] = await db
    .select({ tokenHash: schema.roomPass.tokenHash })
    .from(schema.roomPass)
    .where(and(eq(schema.roomPass.roomId, roomId), inArray(schema.roomPass.tokenHash, hashes)));
  if (!row) return false;
  await db.update(schema.roomPass).set({ lastUsedAt: new Date() }).where(eq(schema.roomPass.tokenHash, row.tokenHash));
  return true;
}

export async function issuePass(roomId: string, name: string) {
  const token = randomBytes(24).toString("base64url");
  await db.insert(schema.roomPass).values({ tokenHash: hash(token), roomId, name });
  return token;
}

/** Odadaki moderatörlerin listesi hemen yenilensin */
async function notifyHosts(roomId: string, payload: object) {
  await roomService()
    .sendData(livekitRoomName(roomId), new TextEncoder().encode(JSON.stringify(payload)), DataPacket_Kind.RELIABLE, { topic: LOBBY_TOPIC })
    .catch(() => undefined);
}

export async function createLobbyRequest(roomId: string, name: string, reference?: string) {
  const id = newId();
  const secret = randomBytes(18).toString("base64url");
  const ref = reference?.trim().slice(0, 60) || null;
  await db.insert(schema.lobbyRequest).values({ id, roomId, name, reference: ref, secretHash: hash(secret) });
  await notifyHosts(roomId, { type: "knock", name });
  return { id, secret };
}

/** Bekleme salonunda kısa yazışma: moderatör sorar, misafir yanıtlar */
export async function addLobbyMessage(roomId: string, id: string, from: LobbyMessage["from"], text: string) {
  const clean = text.replace(/\s+/g, " ").trim().slice(0, LOBBY_MESSAGE_MAX);
  if (!clean) return false;
  const [row] = await db
    .select({ messages: schema.lobbyRequest.messages })
    .from(schema.lobbyRequest)
    .where(and(eq(schema.lobbyRequest.id, id), eq(schema.lobbyRequest.roomId, roomId), eq(schema.lobbyRequest.status, "pending")));
  if (!row || row.messages.length >= LOBBY_MESSAGES_LIMIT) return false;
  await db
    .update(schema.lobbyRequest)
    .set({ messages: [...row.messages, { from, text: clean, at: Date.now() }] })
    .where(eq(schema.lobbyRequest.id, id));
  if (from === "guest") await notifyHosts(roomId, { type: "reply" });
  return true;
}

/** Misafir kendi isteğini sorar (gizli anahtarla) */
export async function getRequestForGuest(id: string, secret: string) {
  const [row] = await db.select().from(schema.lobbyRequest).where(eq(schema.lobbyRequest.id, id));
  if (!row || row.secretHash !== hash(secret)) return null;
  return row;
}

export async function markJoined(id: string) {
  await db.update(schema.lobbyRequest).set({ status: "joined" }).where(eq(schema.lobbyRequest.id, id));
}

export async function pendingRequests(roomId: string) {
  return db
    .select({
      id: schema.lobbyRequest.id,
      name: schema.lobbyRequest.name,
      reference: schema.lobbyRequest.reference,
      messages: schema.lobbyRequest.messages,
      createdAt: schema.lobbyRequest.createdAt,
    })
    .from(schema.lobbyRequest)
    .where(
      and(
        eq(schema.lobbyRequest.roomId, roomId),
        eq(schema.lobbyRequest.status, "pending"),
        gt(schema.lobbyRequest.createdAt, new Date(Date.now() - REQUEST_TTL_MS)),
      ),
    )
    .orderBy(desc(schema.lobbyRequest.createdAt))
    .limit(30);
}

export async function decide(roomId: string, id: string | "all", action: "admit" | "deny") {
  const status = action === "admit" ? "admitted" : "denied";
  const where =
    id === "all"
      ? and(eq(schema.lobbyRequest.roomId, roomId), eq(schema.lobbyRequest.status, "pending"))
      : and(eq(schema.lobbyRequest.id, id), eq(schema.lobbyRequest.roomId, roomId), eq(schema.lobbyRequest.status, "pending"));
  const rows = await db.update(schema.lobbyRequest).set({ status, decidedAt: new Date() }).where(where).returning({ id: schema.lobbyRequest.id });
  return rows.length;
}

export const isExpired = (createdAt: Date) => Date.now() - createdAt.getTime() > REQUEST_TTL_MS;
