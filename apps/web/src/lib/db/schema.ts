import { bigint, boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

// ---- Better Auth tabloları ----
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Site yöneticisinin engellediği hesap: giriş yapamaz, salonları kapalıdır */
  blocked: boolean("blocked").notNull().default(false),
  /** Yöneticinin atadığı site moderatörü (toplantı moderatöründen ayrıdır) */
  siteModerator: boolean("site_moderator").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ---- Uygulama tabloları ----
/** Şirket / çalışma alanı. Plan burada tutulur. */
export const workspace = pgTable("workspace", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  plan: text("plan").notNull().default("free"), // "free" | "premium"
  kind: text("kind").notNull().default("company"), // "company" | "personal"
  ownerId: text("owner_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  inviteToken: text("invite_token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const workspaceMember = pgTable(
  "workspace_member",
  {
    workspaceId: text("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"), // "owner" | "member"
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.userId] }), index("member_user_idx").on(t.userId)],
);

/** Kalıcı toplantı odası; linki her zaman aynıdır. */
export const room = pgTable(
  "room",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    /** Moderatör linkinin kodu: bu linkle gelen hesapsız kişi de moderatör olur */
    hostCode: text("host_code"),
    /** Bekleme salonu: misafirler moderatör kabul edene kadar kapıda bekler */
    lobby: boolean("lobby").notNull().default(true),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("room_code_idx").on(t.code), uniqueIndex("room_host_code_idx").on(t.hostCode), index("room_ws_idx").on(t.workspaceId)],
);

/** Önceden planlanan toplantı. autoRecord açıksa saatinde kayıt kendiliğinden başlar. */
export const scheduledMeeting = pgTable(
  "scheduled_meeting",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
    roomId: text("room_id").notNull().references(() => room.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    autoRecord: boolean("auto_record").notNull().default(true),
    /** Otomatik kaydın başlatıldığı an (bir kez) */
    recordStartedAt: timestamp("record_started_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("sched_ws_idx").on(t.workspaceId), index("sched_starts_idx").on(t.startsAt)],
);

/** Toplantı kaydı (LiveKit Egress ile MP4) */
export const recording = pgTable(
  "recording",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
    roomId: text("room_id").references(() => room.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    egressId: text("egress_id").notNull(),
    /** starting | active | complete | failed */
    status: text("status").notNull().default("starting"),
    startedByName: text("started_by_name"),
    scheduledId: text("scheduled_id").references(() => scheduledMeeting.id, { onDelete: "set null" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    durationSec: integer("duration_sec"),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    error: text("error"),
  },
  (t) => [uniqueIndex("recording_egress_idx").on(t.egressId), index("recording_ws_idx").on(t.workspaceId)],
);

/** Bekleme salonundaki giriş isteği */
export const lobbyRequest = pgTable(
  "lobby_request",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id").notNull().references(() => room.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** "Şunun referansıyla geliyorum" (isteğe bağlı) */
    reference: text("reference"),
    /** Girmeden önce moderatörle kısa yazışma */
    messages: jsonb("messages").$type<{ from: "host" | "guest"; text: string; at: number }[]>().notNull().default([]),
    /** Misafirin durumunu sorgulaması için gizli anahtarın özeti */
    secretHash: text("secret_hash").notNull(),
    /** pending | admitted | denied | joined */
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [index("lobby_room_idx").on(t.roomId, t.status)],
);

/** Bir kez kabul edilen misafirin o odaya tekrar beklemeden girmesini sağlayan geçiş */
export const roomPass = pgTable(
  "room_pass",
  {
    tokenHash: text("token_hash").primaryKey(),
    roomId: text("room_id").notNull().references(() => room.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  },
  (t) => [index("room_pass_room_idx").on(t.roomId)],
);

/** Moderatörün odaya bıraktığı belge (PDF, resim, ofis dosyası) ya da yazı. Oda silinene kadar durur. */
export const roomDocument = pgTable(
  "room_document",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id").notNull().references(() => room.id, { onDelete: "cascade" }),
    /** file | text */
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    mimeType: text("mime_type"),
    sizeBytes: integer("size_bytes"),
    createdByName: text("created_by_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("room_doc_room_idx").on(t.roomId)],
);
