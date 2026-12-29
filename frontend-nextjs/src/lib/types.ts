export type ChannelType = "whatsapp_evolution" | "whatsapp_cloud" | "line";

export type UserRole = "super_admin" | "tenant_admin" | "cs_agent";

export type ConversationMode = "BOT_ACTIVE" | "HUMAN_TAKEOVER" | "NEEDS_ADMIN";

export type BotDecision =
  | "REPLIED"
  | "SKIPPED_NOT_FOUND"
  | "SKIPPED_OUT_OF_STOCK"
  | "SKIPPED_HUMAN_MODE";

export interface UserAccount {
  id: number;
  tenantId: number | null;
  name: string;
  email: string;
  role: UserRole;
  assignedInstance: string;
  customSystemPrompt: string;
  isActive: boolean;
  lastLoginAt: string;
}

export interface Tenant {
  id: number;
  slug: string;
  name: string;
  systemPrompt: string;
  minSimilarity: number;
  replyDelayMs: number;
  skipWhenOutOfStock: boolean;
}

export interface ChatMessage {
  id: number;
  direction: "inbound" | "outbound_bot" | "outbound_admin";
  body: string;
  createdAt: string;
}

export interface Conversation {
  id: number;
  tenantId: number;
  channel: ChannelType;
  instanceName: string;
  customerName: string;
  customerId: string;
  mode: ConversationMode;
  unreadCount: number;
  lastMessageAt: string;
  lastDecision: BotDecision;
  matchedSku: string | null;
  similarityScore: number | null;
  decisionReason: string;
  messages: ChatMessage[];
}

export interface Product {
  id: number;
  tenantId: number;
  sku: string;
  name: string;
  nameZh: string;
  category: string;
  priceTwd: number;
  stock: number;
  isActive: boolean;
  lastSyncedAt: string;
}

export interface ChannelConnection {
  id: number;
  tenantId: number;
  channel: ChannelType;
  instanceName: string;
  phoneOrId: string;
  status: "connected" | "awaiting_qr" | "disconnected";
  webhookUrl: string;
  lastConnectedAt: string;
}

export type StyleLanguage = "id" | "jv" | "zh-TW" | "mix";

export interface StyleExample {
  id: number;
  tenantId: number;
  languageTag: StyleLanguage;
  customerMessage: string;
  adminReply: string;
  createdAt: string;
}
