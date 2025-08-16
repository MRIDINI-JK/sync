import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const devices = pgTable("devices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull().default("mobile"), // mobile, desktop, tablet
  ipAddress: text("ip_address").notNull(),
  status: text("status").notNull().default("disconnected"), // connected, disconnected, pending
  position: jsonb("position").$type<{ x: number; y: number; gridSize: string }>(),
  volume: integer("volume").notNull().default(75),
  isMuted: boolean("is_muted").notNull().default(false),
  lastSeen: timestamp("last_seen").notNull().default(sql`now()`),
  sessionId: varchar("session_id"),
});

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  mainDeviceId: varchar("main_device_id").references(() => devices.id),
  currentTrackId: varchar("current_track_id"),
  isPlaying: boolean("is_playing").notNull().default(false),
  currentTime: integer("current_time").notNull().default(0), // in milliseconds
  masterVolume: integer("master_volume").notNull().default(75),
  syncTimestamp: timestamp("sync_timestamp").default(sql`now()`),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  otpCode: text("otp_code"),
  otpExpiry: timestamp("otp_expiry"),
});

export const tracks = pgTable("tracks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  artist: text("artist").notNull(),
  duration: integer("duration").notNull(), // in milliseconds
  filePath: text("file_path").notNull(),
  sessionId: varchar("session_id").references(() => sessions.id),
  addedBy: varchar("added_by").references(() => devices.id),
  addedAt: timestamp("added_at").notNull().default(sql`now()`),
});

export const syncEvents = pgTable("sync_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => sessions.id).notNull(),
  deviceId: varchar("device_id").references(() => devices.id).notNull(),
  eventType: text("event_type").notNull(), // play, pause, seek, volume, position
  eventData: jsonb("event_data"),
  timestamp: timestamp("timestamp").notNull().default(sql`now()`),
  latency: integer("latency"), // in milliseconds
});

// Insert schemas
export const insertDeviceSchema = createInsertSchema(devices).omit({
  id: true,
  lastSeen: true,
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
  syncTimestamp: true,
});

export const insertTrackSchema = createInsertSchema(tracks).omit({
  id: true,
  addedAt: true,
});

export const insertSyncEventSchema = createInsertSchema(syncEvents).omit({
  id: true,
  timestamp: true,
});

// Types
export type Device = typeof devices.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Track = typeof tracks.$inferSelect;
export type SyncEvent = typeof syncEvents.$inferSelect;

export type InsertDevice = z.infer<typeof insertDeviceSchema>;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type InsertTrack = z.infer<typeof insertTrackSchema>;
export type InsertSyncEvent = z.infer<typeof insertSyncEventSchema>;

// WebSocket message types
export type WebSocketMessage = {
  type: 'device_connected' | 'device_disconnected' | 'position_assigned' | 'play' | 'pause' | 'seek' | 'volume_change' | 'sync_request' | 'sync_response' | 'track_change';
  deviceId?: string;
  sessionId?: string;
  data?: any;
  timestamp: number;
};
