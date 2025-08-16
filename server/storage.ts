import { type Device, type Session, type Track, type SyncEvent, type InsertDevice, type InsertSession, type InsertTrack, type InsertSyncEvent } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Device methods
  getDevice(id: string): Promise<Device | undefined>;
  getDeviceByIP(ipAddress: string): Promise<Device | undefined>;
  createDevice(device: InsertDevice): Promise<Device>;
  updateDevice(id: string, updates: Partial<Device>): Promise<Device | undefined>;
  deleteDevice(id: string): Promise<boolean>;
  getDevicesBySession(sessionId: string): Promise<Device[]>;
  
  // Session methods
  getSession(id: string): Promise<Session | undefined>;
  createSession(session: InsertSession): Promise<Session>;
  updateSession(id: string, updates: Partial<Session>): Promise<Session | undefined>;
  deleteSession(id: string): Promise<boolean>;
  getActiveSessions(): Promise<Session[]>;
  
  // Track methods
  getTrack(id: string): Promise<Track | undefined>;
  createTrack(track: InsertTrack): Promise<Track>;
  getTracksBySession(sessionId: string): Promise<Track[]>;
  deleteTrack(id: string): Promise<boolean>;
  
  // Sync event methods
  createSyncEvent(event: InsertSyncEvent): Promise<SyncEvent>;
  getSyncEventsBySession(sessionId: string, limit?: number): Promise<SyncEvent[]>;
  getLatencyStats(sessionId: string): Promise<{ average: number; max: number; min: number }>;
}

export class MemStorage implements IStorage {
  private devices: Map<string, Device> = new Map();
  private sessions: Map<string, Session> = new Map();
  private tracks: Map<string, Track> = new Map();
  private syncEvents: Map<string, SyncEvent> = new Map();

  // Device methods
  async getDevice(id: string): Promise<Device | undefined> {
    return this.devices.get(id);
  }

  async getDeviceByIP(ipAddress: string): Promise<Device | undefined> {
    return Array.from(this.devices.values()).find(device => device.ipAddress === ipAddress);
  }

  async createDevice(insertDevice: InsertDevice): Promise<Device> {
    const id = randomUUID();
    const device: Device = {
      id,
      name: insertDevice.name,
      type: insertDevice.type || "mobile",
      ipAddress: insertDevice.ipAddress,
      status: insertDevice.status || "disconnected",
      position: insertDevice.position || null,
      volume: insertDevice.volume || 75,
      isMuted: insertDevice.isMuted || false,
      lastSeen: new Date(),
      sessionId: insertDevice.sessionId || null,
    };
    this.devices.set(id, device);
    return device;
  }

  async updateDevice(id: string, updates: Partial<Device>): Promise<Device | undefined> {
    const device = this.devices.get(id);
    if (!device) return undefined;
    
    const updatedDevice = { ...device, ...updates, lastSeen: new Date() };
    this.devices.set(id, updatedDevice);
    return updatedDevice;
  }

  async deleteDevice(id: string): Promise<boolean> {
    return this.devices.delete(id);
  }

  async getDevicesBySession(sessionId: string): Promise<Device[]> {
    return Array.from(this.devices.values()).filter(device => device.sessionId === sessionId);
  }

  // Session methods
  async getSession(id: string): Promise<Session | undefined> {
    return this.sessions.get(id);
  }

  async createSession(insertSession: InsertSession): Promise<Session> {
    const id = randomUUID();
    const session: Session = {
      id,
      name: insertSession.name,
      mainDeviceId: insertSession.mainDeviceId || null,
      currentTrackId: insertSession.currentTrackId || null,
      isPlaying: insertSession.isPlaying || false,
      currentTime: insertSession.currentTime || 0,
      masterVolume: insertSession.masterVolume || 75,
      syncTimestamp: new Date(),
      createdAt: new Date(),
    };
    this.sessions.set(id, session);
    return session;
  }

  async updateSession(id: string, updates: Partial<Session>): Promise<Session | undefined> {
    const session = this.sessions.get(id);
    if (!session) return undefined;
    
    const updatedSession = { ...session, ...updates, syncTimestamp: new Date() };
    this.sessions.set(id, updatedSession);
    return updatedSession;
  }

  async deleteSession(id: string): Promise<boolean> {
    return this.sessions.delete(id);
  }

  async getActiveSessions(): Promise<Session[]> {
    return Array.from(this.sessions.values());
  }

  // Track methods
  async getTrack(id: string): Promise<Track | undefined> {
    return this.tracks.get(id);
  }

  async createTrack(insertTrack: InsertTrack): Promise<Track> {
    const id = randomUUID();
    const track: Track = {
      id,
      title: insertTrack.title,
      artist: insertTrack.artist,
      duration: insertTrack.duration,
      filePath: insertTrack.filePath,
      sessionId: insertTrack.sessionId || null,
      addedBy: insertTrack.addedBy || null,
      addedAt: new Date(),
    };
    this.tracks.set(id, track);
    return track;
  }

  async getTracksBySession(sessionId: string): Promise<Track[]> {
    return Array.from(this.tracks.values()).filter(track => track.sessionId === sessionId);
  }

  async deleteTrack(id: string): Promise<boolean> {
    return this.tracks.delete(id);
  }

  // Sync event methods
  async createSyncEvent(insertEvent: InsertSyncEvent): Promise<SyncEvent> {
    const id = randomUUID();
    const event: SyncEvent = {
      id,
      sessionId: insertEvent.sessionId,
      deviceId: insertEvent.deviceId,
      eventType: insertEvent.eventType,
      eventData: insertEvent.eventData || null,
      timestamp: new Date(),
      latency: insertEvent.latency || null,
    };
    this.syncEvents.set(id, event);
    return event;
  }

  async getSyncEventsBySession(sessionId: string, limit = 100): Promise<SyncEvent[]> {
    return Array.from(this.syncEvents.values())
      .filter(event => event.sessionId === sessionId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  async getLatencyStats(sessionId: string): Promise<{ average: number; max: number; min: number }> {
    const events = await this.getSyncEventsBySession(sessionId, 50);
    const latencies = events.map(e => e.latency || 0).filter(l => l > 0);
    
    if (latencies.length === 0) {
      return { average: 0, max: 0, min: 0 };
    }

    return {
      average: Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length),
      max: Math.max(...latencies),
      min: Math.min(...latencies),
    };
  }
}

export const storage = new MemStorage();
