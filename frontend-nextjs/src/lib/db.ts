import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  SAMPLE_CHANNELS,
  SAMPLE_CONVERSATIONS,
  SAMPLE_PRODUCTS,
  SAMPLE_TENANTS,
  SAMPLE_USERS,
} from "./sample-data";
import type {
  BotDecision,
  ChannelConnection,
  ChatMessage,
  Conversation,
  ConversationMode,
  Product,
  StyleExample,
  StyleLanguage,
  Tenant,
  UserAccount,
  UserRole,
} from "./types";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "smartcs_local.sqlite");
export const SESSION_COOKIE_NAME = "smartcs_session";
const DEFAULT_DEMO_PASSWORD = "admin123";

let instance: DatabaseSync | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS tenants (
      id INTEGER PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      system_prompt TEXT NOT NULL,
      min_similarity REAL NOT NULL DEFAULT 0.72,
      reply_delay_ms INTEGER NOT NULL DEFAULT 2500,
      skip_when_out_of_stock INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'cs_agent',
      assigned_instance TEXT NOT NULL DEFAULT '',
      custom_system_prompt TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT NOT NULL DEFAULT 'Baru dibuat'
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      tenant_id INTEGER NOT NULL,
      sku TEXT NOT NULL,
      name TEXT NOT NULL,
      name_zh TEXT NOT NULL,
      category TEXT NOT NULL,
      price_twd REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      last_synced_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS channels (
      id INTEGER PRIMARY KEY,
      tenant_id INTEGER NOT NULL,
      channel TEXT NOT NULL,
      instance_name TEXT NOT NULL,
      phone_or_id TEXT NOT NULL,
      status TEXT NOT NULL,
      webhook_url TEXT NOT NULL,
      last_connected_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY,
      tenant_id INTEGER NOT NULL,
      channel TEXT NOT NULL,
      instance_name TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      mode TEXT NOT NULL,
      unread_count INTEGER NOT NULL DEFAULT 0,
      last_message_at TEXT NOT NULL,
      last_decision TEXT NOT NULL,
      matched_sku TEXT NULL,
      similarity_score REAL NULL,
      decision_reason TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conversation_id INTEGER NOT NULL,
      direction TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS style_examples (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      language_tag TEXT NOT NULL DEFAULT 'id',
      customer_message TEXT NOT NULL,
      admin_reply TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cs_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conversation_id INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      target TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_change_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      new_password_hash TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL
    );
  `);

  // Seed contoh gaya bahasa awal (Indonesia, Jawa, Mandarin Taiwan, Campuran)
  // jika tabel style_examples masih kosong.
  const styleCnt = db
    .prepare("SELECT COUNT(*) AS cnt FROM style_examples")
    .get();
  if (Number(styleCnt?.cnt ?? 0) === 0) {
    const insertStyle = db.prepare(
      "INSERT INTO style_examples (tenant_id, language_tag, customer_message, admin_reply, created_at) VALUES (?, ?, ?, ?, ?)"
    );
    const nowLabel = "Starter";
    insertStyle.run(
      1,
      "id",
      "Halo kak, charger iPhone 20W ready?",
      "Ready Kak! Adaptor Fast Charging USB-C 20W masih ada stoknya sesuai katalog. Kalau mau diambil langsung kabari aja ya.",
      nowLabel
    );
    insertStyle.run(
      1,
      "jv",
      "Mas, charger HP sing 20W isih ono po ora? Piro regane?",
      "Isih ready, Mas! Regane sesuai data katalog ya, yen arep order langsung kabari wae.",
      nowLabel
    );
    insertStyle.run(
      1,
      "zh-TW",
      "請問20W快充頭還有現貨嗎？",
      "有的喔！目前有現貨，價格以系統標示為準，需要幫您保留可以跟我說～",
      nowLabel
    );
    insertStyle.run(
      1,
      "mix",
      "Kak mau bayar GoPay gae ibu nang Indo piye carane?",
      "Gampang banget Kak! Tinggal pilih layanan GoPay di Kartuku Taiwan, masukin nomor tujuan Indo sama nominalnya, terus bayar pakai TWD ya.",
      nowLabel
    );
  }

  // Safe migration for existing SQLite files created before password_hash existed
  const cols = db.prepare("PRAGMA table_info(users)").all();
  const hasPasswordHash = cols.some((c) => c.name === "password_hash");
  if (!hasPasswordHash) {
    db.exec("ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''");
  }

  // Ensure every existing user without a password hash gets the default local demo hash
  const usersWithoutPw = db
    .prepare("SELECT id FROM users WHERE password_hash = '' OR password_hash IS NULL")
    .all();
  if (usersWithoutPw.length > 0) {
    const updatePw = db.prepare("UPDATE users SET password_hash = ? WHERE id = ?");
    for (const row of usersWithoutPw) {
      updatePw.run(hashPassword(DEFAULT_DEMO_PASSWORD), Number(row.id));
    }
  }
}

function seedIfEmpty(db: DatabaseSync) {
  const countRow = db.prepare("SELECT COUNT(*) AS cnt FROM tenants").get();
  if (Number(countRow?.cnt ?? 0) > 0) return;

  const insertTenant = db.prepare(
    "INSERT INTO tenants (id, slug, name, system_prompt, min_similarity, reply_delay_ms, skip_when_out_of_stock) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  for (const t of SAMPLE_TENANTS) {
    insertTenant.run(
      t.id,
      t.slug,
      t.name,
      t.systemPrompt,
      t.minSimilarity,
      t.replyDelayMs,
      t.skipWhenOutOfStock ? 1 : 0
    );
  }

  const insertUser = db.prepare(
    "INSERT INTO users (id, tenant_id, name, email, password_hash, role, assigned_instance, custom_system_prompt, is_active, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  for (const u of SAMPLE_USERS) {
    insertUser.run(
      u.id,
      u.tenantId,
      u.name,
      u.email,
      hashPassword(DEFAULT_DEMO_PASSWORD),
      u.role,
      u.assignedInstance,
      u.customSystemPrompt,
      u.isActive ? 1 : 0,
      u.lastLoginAt
    );
  }

  const insertProduct = db.prepare(
    "INSERT INTO products (id, tenant_id, sku, name, name_zh, category, price_twd, stock, is_active, last_synced_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  for (const p of SAMPLE_PRODUCTS) {
    insertProduct.run(
      p.id,
      p.tenantId,
      p.sku,
      p.name,
      p.nameZh,
      p.category,
      p.priceTwd,
      p.stock,
      p.isActive ? 1 : 0,
      p.lastSyncedAt
    );
  }

  const insertChannel = db.prepare(
    "INSERT INTO channels (id, tenant_id, channel, instance_name, phone_or_id, status, webhook_url, last_connected_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );
  for (const ch of SAMPLE_CHANNELS) {
    insertChannel.run(
      ch.id,
      ch.tenantId,
      ch.channel,
      ch.instanceName,
      ch.phoneOrId,
      ch.status,
      ch.webhookUrl,
      ch.lastConnectedAt
    );
  }

  const insertConv = db.prepare(
    "INSERT INTO conversations (id, tenant_id, channel, instance_name, customer_name, customer_id, mode, unread_count, last_message_at, last_decision, matched_sku, similarity_score, decision_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const insertMsg = db.prepare(
    "INSERT INTO messages (conversation_id, direction, body, created_at) VALUES (?, ?, ?, ?)"
  );
  for (const c of SAMPLE_CONVERSATIONS) {
    insertConv.run(
      c.id,
      c.tenantId,
      c.channel,
      c.instanceName,
      c.customerName,
      c.customerId,
      c.mode,
      c.unreadCount,
      c.lastMessageAt,
      c.lastDecision,
      c.matchedSku,
      c.similarityScore,
      c.decisionReason
    );
    for (const m of c.messages) {
      insertMsg.run(c.id, m.direction, m.body, m.createdAt);
    }
  }
}

export function getDb(): DatabaseSync {
  if (!instance) {
    fs.mkdirSync(DB_DIR, { recursive: true });
    instance = new DatabaseSync(DB_PATH);
    initSchema(instance);
    seedIfEmpty(instance);
  }
  return instance;
}

function mapUserRow(r: Record<string, unknown>): UserAccount {
  return {
    id: Number(r.id),
    tenantId: r.tenant_id === null ? null : Number(r.tenant_id),
    name: String(r.name),
    email: String(r.email),
    role: String(r.role) as UserRole,
    assignedInstance: String(r.assigned_instance ?? ""),
    customSystemPrompt: String(r.custom_system_prompt ?? ""),
    isActive: Number(r.is_active) === 1,
    lastLoginAt: String(r.last_login_at ?? "—"),
  };
}

export function authenticateUser(
  email: string,
  password: string
): UserAccount | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM users WHERE lower(email) = lower(?)")
    .get(email.trim());

  if (!row) return null;
  if (Number(row.is_active) !== 1) return null;
  if (!verifyPassword(password, String(row.password_hash ?? ""))) return null;

  const now = new Date();
  const label = now.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(
    label,
    Number(row.id)
  );

  return { ...mapUserRow(row), lastLoginAt: label };
}

export function createSession(userId: number): { token: string; expiresAt: number } {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  const expiresAt = now + 1000 * 60 * 60 * 24 * 7; // 7 hari
  db.prepare(
    "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
  ).run(token, userId, expiresAt, now);
  return { token, expiresAt };
}

export function getSessionUser(token: string | undefined): UserAccount | null {
  if (!token) return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.*, s.expires_at FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);

  if (!row) return null;
  if (Number(row.expires_at) < Date.now() || Number(row.is_active) !== 1) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }
  return mapUserRow(row);
}

export function deleteSession(token: string | undefined): void {
  if (!token) return;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function getBootstrapState(): {
  tenants: Tenant[];
  users: UserAccount[];
  products: Product[];
  channels: ChannelConnection[];
  conversations: Conversation[];
  dbFile: string;
} {
  const db = getDb();

  const tenants: Tenant[] = db
    .prepare("SELECT * FROM tenants ORDER BY id ASC")
    .all()
    .map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      name: String(r.name),
      systemPrompt: String(r.system_prompt),
      minSimilarity: Number(r.min_similarity),
      replyDelayMs: Number(r.reply_delay_ms),
      skipWhenOutOfStock: Number(r.skip_when_out_of_stock) === 1,
    }));

  const users: UserAccount[] = db
    .prepare("SELECT * FROM users ORDER BY id ASC")
    .all()
    .map(mapUserRow);

  const products: Product[] = db
    .prepare("SELECT * FROM products ORDER BY id ASC")
    .all()
    .map((r) => ({
      id: Number(r.id),
      tenantId: Number(r.tenant_id),
      sku: String(r.sku),
      name: String(r.name),
      nameZh: String(r.name_zh ?? ""),
      category: String(r.category ?? ""),
      priceTwd: Number(r.price_twd),
      stock: Number(r.stock),
      isActive: Number(r.is_active) === 1,
      lastSyncedAt: String(r.last_synced_at),
    }));

  const channels: ChannelConnection[] = db
    .prepare("SELECT * FROM channels ORDER BY id ASC")
    .all()
    .map((r) => ({
      id: Number(r.id),
      tenantId: Number(r.tenant_id),
      channel: String(r.channel) as ChannelConnection["channel"],
      instanceName: String(r.instance_name),
      phoneOrId: String(r.phone_or_id),
      status: String(r.status) as ChannelConnection["status"],
      webhookUrl: String(r.webhook_url),
      lastConnectedAt: String(r.last_connected_at),
    }));

  const allMessages = db
    .prepare("SELECT * FROM messages ORDER BY id ASC")
    .all();

  const messagesByConv = new Map<number, ChatMessage[]>();
  for (const m of allMessages) {
    const cid = Number(m.conversation_id);
    const list = messagesByConv.get(cid) ?? [];
    list.push({
      id: Number(m.id),
      direction: String(m.direction) as ChatMessage["direction"],
      body: String(m.body),
      createdAt: String(m.created_at),
    });
    messagesByConv.set(cid, list);
  }

  const conversations: Conversation[] = db
    .prepare("SELECT * FROM conversations ORDER BY id ASC")
    .all()
    .map((r) => {
      const id = Number(r.id);
      return {
        id,
        tenantId: Number(r.tenant_id),
        channel: String(r.channel) as Conversation["channel"],
        instanceName: String(r.instance_name),
        customerName: String(r.customer_name),
        customerId: String(r.customer_id),
        mode: String(r.mode) as ConversationMode,
        unreadCount: Number(r.unread_count),
        lastMessageAt: String(r.last_message_at),
        lastDecision: String(r.last_decision) as BotDecision,
        matchedSku: r.matched_sku === null ? null : String(r.matched_sku),
        similarityScore:
          r.similarity_score === null ? null : Number(r.similarity_score),
        decisionReason: String(r.decision_reason),
        messages: messagesByConv.get(id) ?? [],
      };
    });

  return {
    tenants,
    users,
    products,
    channels,
    conversations,
    dbFile: "data/smartcs_local.sqlite",
  };
}

export function updateTenantRecord(t: Tenant): void {
  const db = getDb();
  db.prepare(
    "UPDATE tenants SET system_prompt = ?, min_similarity = ?, reply_delay_ms = ?, skip_when_out_of_stock = ? WHERE id = ?"
  ).run(
    t.systemPrompt,
    t.minSimilarity,
    t.replyDelayMs,
    t.skipWhenOutOfStock ? 1 : 0,
    t.id
  );
}

export function createUserRecord(
  data: Omit<UserAccount, "id" | "lastLoginAt">,
  rawPassword: string = DEFAULT_DEMO_PASSWORD
): UserAccount {
  const db = getDb();
  const res = db
    .prepare(
      "INSERT INTO users (tenant_id, name, email, password_hash, role, assigned_instance, custom_system_prompt, is_active, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .run(
      data.tenantId,
      data.name,
      data.email,
      hashPassword(rawPassword),
      data.role,
      data.assignedInstance,
      data.customSystemPrompt,
      data.isActive ? 1 : 0,
      "Baru dibuat"
    );

  return {
    ...data,
    id: Number(res.lastInsertRowid),
    lastLoginAt: "Baru dibuat",
  };
}

export function updateUserRecord(u: UserAccount): void {
  const db = getDb();
  db.prepare(
    "UPDATE users SET tenant_id = ?, name = ?, email = ?, role = ?, assigned_instance = ?, custom_system_prompt = ?, is_active = ? WHERE id = ?"
  ).run(
    u.tenantId,
    u.name,
    u.email,
    u.role,
    u.assignedInstance,
    u.customSystemPrompt,
    u.isActive ? 1 : 0,
    u.id
  );
}

export function deleteUserRecord(id: number): void {
  const db = getDb();
  db.prepare("DELETE FROM users WHERE id = ?").run(id);
}

export function updateConversationModeRecord(
  id: number,
  mode: ConversationMode,
  decision: BotDecision,
  reason: string
): void {
  const db = getDb();
  db.prepare(
    "UPDATE conversations SET mode = ?, last_decision = ?, decision_reason = ? WHERE id = ?"
  ).run(mode, decision, reason, id);
}

export function addAdminMessageRecord(
  conversationId: number,
  body: string,
  timestamp: string
): ChatMessage {
  const db = getDb();
  const res = db
    .prepare(
      "INSERT INTO messages (conversation_id, direction, body, created_at) VALUES (?, 'outbound_admin', ?, ?)"
    )
    .run(conversationId, body, timestamp);

  db.prepare(
    "UPDATE conversations SET mode = 'HUMAN_TAKEOVER', last_message_at = ?, last_decision = 'SKIPPED_HUMAN_MODE', decision_reason = ? WHERE id = ?"
  ).run(
    timestamp,
    "Admin membalas manual melalui dashboard. Bot dijeda otomatis.",
    conversationId
  );

  return {
    id: Number(res.lastInsertRowid),
    direction: "outbound_admin",
    body,
    createdAt: timestamp,
  };
}

export function findOrCreateConversationByExternalId(
  tenantId: number,
  channel: Conversation["channel"],
  instanceName: string,
  customerId: string,
  customerName: string
): Conversation {
  const db = getDb();
  const existing = db
    .prepare(
      "SELECT * FROM conversations WHERE tenant_id = ? AND customer_id = ? LIMIT 1"
    )
    .get(tenantId, customerId);

  if (existing) {
    const id = Number(existing.id);
    const msgs = db
      .prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY id ASC")
      .all(id)
      .map((m) => ({
        id: Number(m.id),
        direction: String(m.direction) as ChatMessage["direction"],
        body: String(m.body),
        createdAt: String(m.created_at),
      }));
    return {
      id,
      tenantId: Number(existing.tenant_id),
      channel: String(existing.channel) as Conversation["channel"],
      instanceName: String(existing.instance_name),
      customerName: String(existing.customer_name),
      customerId: String(existing.customer_id),
      mode: String(existing.mode) as ConversationMode,
      unreadCount: Number(existing.unread_count),
      lastMessageAt: String(existing.last_message_at),
      lastDecision: String(existing.last_decision) as BotDecision,
      matchedSku: existing.matched_sku === null ? null : String(existing.matched_sku),
      similarityScore:
        existing.similarity_score === null ? null : Number(existing.similarity_score),
      decisionReason: String(existing.decision_reason),
      messages: msgs,
    };
  }

  const maxRow = db
    .prepare("SELECT COALESCE(MAX(id), 300) AS max_id FROM conversations")
    .get();
  const newId = Number(maxRow?.max_id ?? 300) + 1;
  const nowLabel = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  db.prepare(
    `INSERT INTO conversations
      (id, tenant_id, channel, instance_name, customer_name, customer_id, mode, unread_count, last_message_at, last_decision, matched_sku, similarity_score, decision_reason)
     VALUES (?, ?, ?, ?, ?, ?, 'BOT_ACTIVE', 0, ?, 'REPLIED', NULL, NULL, 'Percakapan baru dimulai.')`
  ).run(newId, tenantId, channel, instanceName, customerName, customerId, nowLabel);

  return {
    id: newId,
    tenantId,
    channel,
    instanceName,
    customerName,
    customerId,
    mode: "BOT_ACTIVE",
    unreadCount: 0,
    lastMessageAt: nowLabel,
    lastDecision: "REPLIED",
    matchedSku: null,
    similarityScore: null,
    decisionReason: "Percakapan baru dimulai.",
    messages: [],
  };
}

export function addInboundMessageRecord(
  conversationId: number,
  body: string,
  timestamp: string
): ChatMessage {
  const db = getDb();
  const res = db
    .prepare(
      "INSERT INTO messages (conversation_id, direction, body, created_at) VALUES (?, 'inbound', ?, ?)"
    )
    .run(conversationId, body, timestamp);
  db.prepare("UPDATE conversations SET last_message_at = ? WHERE id = ?").run(
    timestamp,
    conversationId
  );
  return {
    id: Number(res.lastInsertRowid),
    direction: "inbound",
    body,
    createdAt: timestamp,
  };
}

export function addBotMessageRecord(
  conversationId: number,
  body: string,
  timestamp: string,
  decision: BotDecision,
  matchedSku: string | null,
  similarityScore: number | null,
  reason: string
): ChatMessage {
  const db = getDb();
  const res = db
    .prepare(
      "INSERT INTO messages (conversation_id, direction, body, created_at) VALUES (?, 'outbound_bot', ?, ?)"
    )
    .run(conversationId, body, timestamp);
  db.prepare(
    `UPDATE conversations
     SET last_message_at = ?, last_decision = ?, matched_sku = ?, similarity_score = ?, decision_reason = ?
     WHERE id = ?`
  ).run(timestamp, decision, matchedSku, similarityScore, reason, conversationId);
  return {
    id: Number(res.lastInsertRowid),
    direction: "outbound_bot",
    body,
    createdAt: timestamp,
  };
}

export function recordSkippedDecision(
  conversationId: number,
  timestamp: string,
  decision: BotDecision,
  matchedSku: string | null,
  similarityScore: number | null,
  reason: string,
  nextMode: ConversationMode
): void {
  const db = getDb();
  db.prepare(
    `UPDATE conversations
     SET mode = ?, last_message_at = ?, last_decision = ?, matched_sku = ?, similarity_score = ?, decision_reason = ?, unread_count = unread_count + 1
     WHERE id = ?`
  ).run(nextMode, timestamp, decision, matchedSku, similarityScore, reason, conversationId);
}

export function getStyleExamples(tenantId: number): StyleExample[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM style_examples WHERE tenant_id = ? ORDER BY id DESC"
    )
    .all(tenantId)
    .map((r) => ({
      id: Number(r.id),
      tenantId: Number(r.tenant_id),
      languageTag: (String(r.language_tag || "id") as StyleLanguage),
      customerMessage: String(r.customer_message),
      adminReply: String(r.admin_reply),
      createdAt: String(r.created_at),
    }));
}

export function addStyleExample(input: {
  tenantId: number;
  languageTag: StyleLanguage;
  customerMessage: string;
  adminReply: string;
}): StyleExample {
  const db = getDb();
  const createdAt = new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
  });
  const res = db
    .prepare(
      "INSERT INTO style_examples (tenant_id, language_tag, customer_message, admin_reply, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      input.tenantId,
      input.languageTag,
      input.customerMessage.trim(),
      input.adminReply.trim(),
      createdAt
    );
  return {
    id: Number(res.lastInsertRowid),
    tenantId: input.tenantId,
    languageTag: input.languageTag,
    customerMessage: input.customerMessage.trim(),
    adminReply: input.adminReply.trim(),
    createdAt,
  };
}

export function deleteStyleExample(id: number): void {
  const db = getDb();
  db.prepare("DELETE FROM style_examples WHERE id = ?").run(id);
}

export function recordNotification(input: {
  conversationId: number;
  eventType: string;
  target: string;
  subject: string;
  body: string;
  status: string;
}): void {
  const db = getDb();
  const createdAt = new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  db.prepare(
    "INSERT INTO cs_notifications (conversation_id, event_type, target, subject, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(
    input.conversationId,
    input.eventType,
    input.target,
    input.subject,
    input.body,
    input.status,
    createdAt
  );
}

export function getRecentNotifications(limit = 30) {
  const db = getDb();
  return db
    .prepare("SELECT * FROM cs_notifications ORDER BY id DESC LIMIT ?")
    .all(limit)
    .map((r) => ({
      id: Number(r.id),
      conversationId: Number(r.conversation_id),
      eventType: String(r.event_type),
      target: String(r.target),
      subject: String(r.subject),
      body: String(r.body),
      status: String(r.status),
      createdAt: String(r.created_at),
    }));
}

export function createPasswordChangeRequest(input: {
  email: string;
  newPassword: string;
  reason: string;
}): { ok: boolean; error?: string } {
  const db = getDb();
  const user = db
    .prepare("SELECT id, email, is_active FROM users WHERE lower(email) = lower(?)")
    .get(input.email.trim());
  if (!user || Number(user.is_active) !== 1) {
    return { ok: false, error: "Akun tidak ditemukan atau sedang nonaktif." };
  }
  const hashed = hashPassword(input.newPassword);
  const createdAt = new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  db.prepare(
    "INSERT INTO password_change_requests (user_id, email, new_password_hash, reason, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)"
  ).run(Number(user.id), String(user.email), hashed, input.reason.trim(), createdAt);
  return { ok: true };
}

export function listPasswordChangeRequests(tenantId: number | null) {
  const db = getDb();
  const sql =
    tenantId === null
      ? `SELECT p.id, p.user_id, p.email, p.reason, p.status, p.created_at, u.name AS user_name, u.tenant_id
         FROM password_change_requests p
         LEFT JOIN users u ON u.id = p.user_id
         ORDER BY p.id DESC LIMIT 30`
      : `SELECT p.id, p.user_id, p.email, p.reason, p.status, p.created_at, u.name AS user_name, u.tenant_id
         FROM password_change_requests p
         LEFT JOIN users u ON u.id = p.user_id
         WHERE u.tenant_id = ?
         ORDER BY p.id DESC LIMIT 30`;
  const rows = tenantId === null ? db.prepare(sql).all() : db.prepare(sql).all(tenantId);
  return rows.map((r) => ({
    id: Number(r.id),
    userId: Number(r.user_id),
    userName: String(r.user_name ?? r.email),
    email: String(r.email),
    reason: String(r.reason ?? ""),
    status: String(r.status) as "pending" | "approved" | "rejected",
    createdAt: String(r.created_at),
  }));
}

export function resolvePasswordChangeRequest(
  requestId: number,
  action: "approve" | "reject",
  adminTenantId: number | null
): { ok: boolean; error?: string } {
  const db = getDb();
  const reqRow = db
    .prepare(
      `SELECT p.*, u.tenant_id FROM password_change_requests p
       LEFT JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    )
    .get(requestId);
  if (!reqRow) return { ok: false, error: "Request tidak ditemukan." };
  if (String(reqRow.status) !== "pending") {
    return { ok: false, error: "Request sudah diproses sebelumnya." };
  }
  if (adminTenantId !== null && Number(reqRow.tenant_id) !== adminTenantId) {
    return { ok: false, error: "Tidak berhak memproses akun tenant lain." };
  }
  if (action === "approve") {
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      String(reqRow.new_password_hash),
      Number(reqRow.user_id)
    );
    // Invalidate existing sessions for security when password changes
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(
      Number(reqRow.user_id)
    );
    db.prepare("UPDATE password_change_requests SET status = 'approved' WHERE id = ?").run(
      requestId
    );
  } else {
    db.prepare("UPDATE password_change_requests SET status = 'rejected' WHERE id = ?").run(
      requestId
    );
  }
  return { ok: true };
}
