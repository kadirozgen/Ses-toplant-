import "server-only";
import fs from "node:fs";
import path from "node:path";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, gt, inArray, isNull, lt, lte, or } from "drizzle-orm";
import { EgressClient, EgressStatus, EncodedFileOutput, EncodedFileType, EncodingOptions } from "livekit-server-sdk";
import { db, schema } from "./db";
import { newId } from "./ids";
import { MAX_RECORDING_MS, RECORDING_KEEP_MS } from "./recording-rules";
import { livekitRoomName, roomService } from "./livekit";

const env = (n: string, dev: string) => process.env[n] ?? (process.env.NODE_ENV === "production" ? "" : dev);

export function egressClient() {
  const url = process.env.LIVEKIT_API_URL ?? (process.env.NEXT_PUBLIC_LIVEKIT_URL ?? "ws://localhost:7880").replace(/^ws/, "http");
  return new EgressClient(url, env("LIVEKIT_API_KEY", "devkey"), env("LIVEKIT_API_SECRET", "secret"));
}

/** Web uygulamasının kayıt dosyalarını okuduğu klasör */
export const recordingsDir = () => process.env.RECORDINGS_DIR || "/recordings";
/** Egress kapsayıcısının dosyayı yazdığı klasör (aynı birim) */
const egressOutDir = () => process.env.EGRESS_OUT_DIR || "/out";
export const recordingFile = (id: string) => path.join(recordingsDir(), `${id}.mp4`);

const ACTIVE = [EgressStatus.EGRESS_STARTING, EgressStatus.EGRESS_ACTIVE, EgressStatus.EGRESS_ENDING];

/** Odada süren kayıt var mı (LiveKit'e sorar) */
export async function activeEgress(livekitName: string) {
  const list = await egressClient().listEgress({ roomName: livekitName, active: true });
  return list.filter((e) => ACTIVE.includes(e.status));
}

export async function startRecording(roomId: string, startedByName: string | null, scheduledId?: string) {
  const [room] = await db.select().from(schema.room).where(eq(schema.room.id, roomId));
  if (!room) return { ok: false as const, error: "Salon bulunamadı." };
  const name = livekitRoomName(roomId);
  if ((await activeEgress(name)).length) return { ok: false as const, error: "Kayıt zaten sürüyor." };

  const id = newId();
  const info = await egressClient().startRoomCompositeEgress(
    name,
    new EncodedFileOutput({ fileType: EncodedFileType.MP4, filepath: `${egressOutDir()}/${id}.mp4` }),
    {
      layout: "speaker",
      // Ekran paylaşımı okunur, sunucuyu yormaz
      encodingOptions: new EncodingOptions({ width: 1280, height: 720, framerate: 15, videoBitrate: 1200, audioBitrate: 96 }),
    },
  );
  const title = `${room.name} · ${new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "medium", timeStyle: "short" })}`;
  await db.insert(schema.recording).values({
    id,
    workspaceId: room.workspaceId,
    roomId,
    title,
    egressId: info.egressId,
    status: "starting",
    startedByName,
    scheduledId,
  });
  return { ok: true as const, id };
}

export async function stopRecording(roomId: string) {
  const list = await activeEgress(livekitRoomName(roomId));
  if (!list.length) return { ok: false as const, error: "Süren kayıt yok." };
  await Promise.all(list.map((e) => egressClient().stopEgress(e.egressId).catch(() => undefined)));
  return { ok: true as const };
}

/** Bitmemiş kayıtların durumunu LiveKit'ten günceller */
export async function syncRecordings(workspaceId?: string) {
  const rows = await db
    .select()
    .from(schema.recording)
    .where(
      workspaceId
        ? and(eq(schema.recording.workspaceId, workspaceId), inArray(schema.recording.status, ["starting", "active"]))
        : inArray(schema.recording.status, ["starting", "active"]),
    );
  for (const r of rows) {
    const [info] = await egressClient()
      .listEgress({ egressId: r.egressId })
      .catch(() => []);
    if (!info) continue;
    let status = r.status;
    if (info.status === EgressStatus.EGRESS_ACTIVE || info.status === EgressStatus.EGRESS_ENDING) status = "active";
    else if (info.status === EgressStatus.EGRESS_COMPLETE || info.status === EgressStatus.EGRESS_LIMIT_REACHED) status = "complete";
    else if (info.status === EgressStatus.EGRESS_FAILED || info.status === EgressStatus.EGRESS_ABORTED) status = "failed";
    if (status === r.status) continue;
    const file = info.fileResults?.[0];
    const durationSec = file?.duration ? Math.round(Number(file.duration) / 1e9) : null;
    let sizeBytes = file?.size ? Number(file.size) : null;
    try {
      sizeBytes = fs.statSync(recordingFile(r.id)).size;
    } catch {}
    await db
      .update(schema.recording)
      .set({
        status,
        endedAt: status === "complete" || status === "failed" ? new Date(Number(info.endedAt) / 1e6 || Date.now()) : null,
        durationSec,
        sizeBytes,
        error: status === "failed" ? info.error || "Kayıt başarısız" : null,
      })
      .where(eq(schema.recording.id, r.id));
  }
}

/** 2 saati dolan kayıtları durdurur */
export async function stopOverlongRecordings() {
  const rows = await db
    .select({ egressId: schema.recording.egressId })
    .from(schema.recording)
    .where(
      and(
        inArray(schema.recording.status, ["starting", "active"]),
        lte(schema.recording.startedAt, new Date(Date.now() - MAX_RECORDING_MS)),
      ),
    );
  await Promise.all(rows.map((r) => egressClient().stopEgress(r.egressId).catch(() => undefined)));
}

/** Saklama süresi dolan kayıtların dosyasını ve satırını siler */
export async function purgeExpiredRecordings() {
  const cutoff = Date.now() - RECORDING_KEEP_MS;
  const rows = await db
    .select({ id: schema.recording.id })
    .from(schema.recording)
    .where(
      or(
        lt(schema.recording.endedAt, new Date(cutoff)),
        // Bitişi hiç bildirilmemiş (takılı kalmış) kayıtlar
        and(isNull(schema.recording.endedAt), lt(schema.recording.startedAt, new Date(cutoff - MAX_RECORDING_MS))),
      ),
    );
  for (const r of rows) {
    // Dosya silinemezse satır kalsın, sonraki turda yeniden denensin
    await fs.promises.rm(recordingFile(r.id), { force: true });
    await db.delete(schema.recording).where(eq(schema.recording.id, r.id));
  }
  return rows.length;
}

const shareSecret = () => env("BETTER_AUTH_SECRET", "dev-secret");

/** Paylaşım linkindeki anahtar. Kayıt silinince link de çalışmaz. */
export const shareKey = (id: string) => createHmac("sha256", shareSecret()).update(`recording-share:${id}`).digest("base64url");

export function validShareKey(id: string, key: string | null | undefined) {
  if (!key || !shareSecret()) return false;
  const a = Buffer.from(key);
  const b = Buffer.from(shareKey(id));
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Saati gelen planlı toplantılarda kaydı başlatır. Odada en az bir kişi olmalı.
 * Toplantı saatinden itibaren 3 saat içinde biri girerse kayıt başlar.
 */
export async function processScheduled(onlyRoomId?: string) {
  const now = new Date();
  const due = await db
    .select()
    .from(schema.scheduledMeeting)
    .where(
      and(
        eq(schema.scheduledMeeting.autoRecord, true),
        isNull(schema.scheduledMeeting.recordStartedAt),
        lte(schema.scheduledMeeting.startsAt, now),
        gt(schema.scheduledMeeting.startsAt, new Date(now.getTime() - 3 * 3600_000)),
        onlyRoomId ? eq(schema.scheduledMeeting.roomId, onlyRoomId) : undefined,
      ),
    );
  if (!due.length) return [];
  const live = new Map((await roomService().listRooms()).map((r) => [r.name, r.numParticipants]));
  const started: string[] = [];
  for (const s of due) {
    if (!live.get(livekitRoomName(s.roomId))) continue;
    // Önce işaretle: iki istek aynı anda gelirse ikinci kez başlamasın
    const claimed = await db
      .update(schema.scheduledMeeting)
      .set({ recordStartedAt: now })
      .where(and(eq(schema.scheduledMeeting.id, s.id), isNull(schema.scheduledMeeting.recordStartedAt)))
      .returning({ id: schema.scheduledMeeting.id });
    if (!claimed.length) continue;
    const r = await startRecording(s.roomId, "Planlı kayıt", s.id).catch((e: Error) => ({ ok: false as const, error: e.message }));
    if (r.ok) started.push(s.id);
  }
  return started;
}
