import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { DataPacket_Kind } from "livekit-server-sdk";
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

export async function createLobbyRequest(roomId: string, name: string) {
  const id = newId();
  const secret = randomBytes(18).toString("base64url");
  await db.insert(schema.lobbyRequest).values({ id, roomId, name, secretHash: hash(secret) });
  // Odadaki moderatörlerin listesi hemen yenilensin
  await roomService()
    .sendData(livekitRoomName(roomId), new TextEncoder().encode(JSON.stringify({ type: "knock", name })), DataPacket_Kind.RELIABLE, { topic: LOBBY_TOPIC })
    .catch(() => undefined);
  return { id, secret };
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
    .select({ id: schema.lobbyRequest.id, name: schema.lobbyRequest.name, createdAt: schema.lobbyRequest.createdAt })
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
