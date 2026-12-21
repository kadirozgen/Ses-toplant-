import "server-only";
import fs from "node:fs";
import path from "node:path";
import { asc, and, eq } from "drizzle-orm";
import { DataPacket_Kind } from "livekit-server-sdk";
import { db, schema } from "./db";
import { newId } from "./ids";
import { livekitRoomName, roomService } from "./livekit";
import { recordingsDir } from "./recording";

export const DOCS_TOPIC = "docs";
export const MAX_DOC_BYTES = 15 * 1024 * 1024;
export const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "text/plain": "txt",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
};

const docsDir = () => process.env.DOCS_DIR || path.join(recordingsDir(), "docs");
export const docFile = (id: string) => path.join(docsDir(), id);

export async function listDocs(roomId: string) {
  return db
    .select({
      id: schema.roomDocument.id,
      kind: schema.roomDocument.kind,
      title: schema.roomDocument.title,
      body: schema.roomDocument.body,
      mimeType: schema.roomDocument.mimeType,
      sizeBytes: schema.roomDocument.sizeBytes,
      createdByName: schema.roomDocument.createdByName,
      createdAt: schema.roomDocument.createdAt,
    })
    .from(schema.roomDocument)
    .where(eq(schema.roomDocument.roomId, roomId))
    .orderBy(asc(schema.roomDocument.createdAt));
}

async function announce(roomId: string, title: string) {
  await roomService()
    .sendData(livekitRoomName(roomId), new TextEncoder().encode(JSON.stringify({ type: "doc", title })), DataPacket_Kind.RELIABLE, { topic: DOCS_TOPIC })
    .catch(() => undefined);
}

export async function addTextDoc(roomId: string, title: string, body: string, by: string | null) {
  const id = newId();
  await db.insert(schema.roomDocument).values({ id, roomId, kind: "text", title, body, createdByName: by });
  await announce(roomId, title);
  return id;
}

export async function addFileDoc(roomId: string, file: File, by: string | null) {
  const id = newId();
  await fs.promises.mkdir(docsDir(), { recursive: true });
  await fs.promises.writeFile(docFile(id), Buffer.from(await file.arrayBuffer()));
  const title = file.name.replace(/[\\/\0]/g, "").slice(0, 120) || "belge";
  await db.insert(schema.roomDocument).values({ id, roomId, kind: "file", title, mimeType: file.type, sizeBytes: file.size, createdByName: by });
  await announce(roomId, title);
  return id;
}

export async function getDoc(roomId: string, id: string) {
  const [row] = await db.select().from(schema.roomDocument).where(and(eq(schema.roomDocument.id, id), eq(schema.roomDocument.roomId, roomId)));
  return row ?? null;
}

export async function deleteDoc(roomId: string, id: string) {
  const doc = await getDoc(roomId, id);
  if (!doc) return false;
  if (doc.kind === "file") await fs.promises.rm(docFile(doc.id), { force: true }).catch(() => undefined);
  await db.delete(schema.roomDocument).where(eq(schema.roomDocument.id, id));
  await announce(roomId, "");
  return true;
}
