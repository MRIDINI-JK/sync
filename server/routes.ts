import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertDeviceSchema, insertSessionSchema, insertTrackSchema, type WebSocketMessage, type Device } from "@shared/schema";
import { z } from "zod";

interface WebSocketClient extends WebSocket {
  deviceId?: string;
  sessionId?: string;
  isAlive?: boolean;
}

interface AudioSyncManager {
  sessions: Map<string, Set<WebSocketClient>>;
  broadcast: (sessionId: string, message: WebSocketMessage, excludeDeviceId?: string) => void;
  addClientToSession: (client: WebSocketClient, sessionId: string, deviceId: string) => void;
  removeClientFromSession: (client: WebSocketClient) => void;
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Audio sync manager
  const syncManager: AudioSyncManager = {
    sessions: new Map(),
    
    broadcast(sessionId: string, message: WebSocketMessage, excludeDeviceId?: string) {
      const clients = this.sessions.get(sessionId);
      if (!clients) return;

      const messageStr = JSON.stringify(message);
      clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN && client.deviceId !== excludeDeviceId) {
          client.send(messageStr);
        }
      });
    },

    addClientToSession(client: WebSocketClient, sessionId: string, deviceId: string) {
      client.sessionId = sessionId;
      client.deviceId = deviceId;
      
      if (!this.sessions.has(sessionId)) {
        this.sessions.set(sessionId, new Set());
      }
      this.sessions.get(sessionId)!.add(client);
    },

    removeClientFromSession(client: WebSocketClient) {
      if (client.sessionId) {
        const clients = this.sessions.get(client.sessionId);
        if (clients) {
          clients.delete(client);
          if (clients.size === 0) {
            this.sessions.delete(client.sessionId);
          }
        }
      }
    }
  };

  // WebSocket connection handling
  wss.on('connection', (ws: WebSocketClient, request) => {
    console.log('New WebSocket connection');
    ws.isAlive = true;

    // Heartbeat
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (data) => {
      try {
        const message: WebSocketMessage = JSON.parse(data.toString());
        const startTime = Date.now();

        switch (message.type) {
          case 'device_connected':
            if (message.deviceId) {
              const device = await storage.getDevice(message.deviceId);
              if (device && device.sessionId) {
                syncManager.addClientToSession(ws, device.sessionId, message.deviceId);
                await storage.updateDevice(message.deviceId, { status: 'connected' });
                
                syncManager.broadcast(device.sessionId, {
                  type: 'device_connected',
                  deviceId: message.deviceId,
                  data: device,
                  timestamp: Date.now()
                }, message.deviceId);
              }
            }
            break;

          case 'play':
          case 'pause':
          case 'seek':
            if (ws.sessionId) {
              const latency = Date.now() - startTime;
              await storage.createSyncEvent({
                sessionId: ws.sessionId,
                deviceId: ws.deviceId!,
                eventType: message.type,
                eventData: message.data,
                latency
              });

              if (message.type === 'play' || message.type === 'pause') {
                await storage.updateSession(ws.sessionId, { isPlaying: message.type === 'play' });
              }

              syncManager.broadcast(ws.sessionId, {
                ...message,
                timestamp: Date.now()
              }, ws.deviceId);
            }
            break;

          case 'position_assigned':
            if (message.deviceId && message.data?.position) {
              await storage.updateDevice(message.deviceId, {
                position: message.data.position,
                status: 'connected'
              });

              if (ws.sessionId) {
                syncManager.broadcast(ws.sessionId, {
                  type: 'position_assigned',
                  deviceId: message.deviceId,
                  data: { position: message.data.position },
                  timestamp: Date.now()
                });
              }
            }
            break;

          case 'volume_change':
            if (message.deviceId && typeof message.data?.volume === 'number') {
              await storage.updateDevice(message.deviceId, { volume: message.data.volume });
              
              if (ws.sessionId) {
                syncManager.broadcast(ws.sessionId, {
                  type: 'volume_change',
                  deviceId: message.deviceId,
                  data: { volume: message.data.volume },
                  timestamp: Date.now()
                }, ws.deviceId);
              }
            }
            break;

          case 'sync_request':
            if (ws.sessionId) {
              const session = await storage.getSession(ws.sessionId);
              if (session) {
                ws.send(JSON.stringify({
                  type: 'sync_response',
                  data: {
                    isPlaying: session.isPlaying,
                    currentTime: session.currentTime,
                    currentTrackId: session.currentTrackId,
                    masterVolume: session.masterVolume
                  },
                  timestamp: Date.now()
                }));
              }
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', async () => {
      if (ws.deviceId) {
        await storage.updateDevice(ws.deviceId, { status: 'disconnected' });
        
        if (ws.sessionId) {
          syncManager.broadcast(ws.sessionId, {
            type: 'device_disconnected',
            deviceId: ws.deviceId,
            timestamp: Date.now()
          });
        }
      }
      syncManager.removeClientFromSession(ws);
    });
  });

  // Heartbeat interval
  setInterval(() => {
    wss.clients.forEach((ws: WebSocketClient) => {
      if (ws.isAlive === false) return ws.terminate();
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  // REST API Routes

  // LAN IP endpoint for QR code
  app.get('/api/lan-ip', (req, res) => {
    const os = require('os');
    const interfaces = os.networkInterfaces();
    let lanIp = null;
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          lanIp = iface.address;
          break;
        }
      }
      if (lanIp) break;
    }
    res.json({ ip: lanIp });
  });
  
  // Device management
  app.post('/api/devices', async (req, res) => {
    try {
      const deviceData = insertDeviceSchema.parse(req.body);
      deviceData.ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      
      const device = await storage.createDevice(deviceData);
      res.json(device);
    } catch (error) {
      res.status(400).json({ error: 'Invalid device data' });
    }
  });

  app.get('/api/devices/:id', async (req, res) => {
    const device = await storage.getDevice(req.params.id);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }
    res.json(device);
  });

  app.patch('/api/devices/:id', async (req, res) => {
    try {
      const updates = req.body;
      const device = await storage.updateDevice(req.params.id, updates);
      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }
      res.json(device);
    } catch (error) {
      res.status(400).json({ error: 'Invalid update data' });
    }
  });

  app.delete('/api/devices/:id', async (req, res) => {
    const success = await storage.deleteDevice(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Device not found' });
    }
    res.json({ success: true });
  });

  // Session management
  app.post('/api/sessions', async (req, res) => {
    try {
      const sessionData = insertSessionSchema.parse(req.body);
      
      // Generate 6-digit OTP
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
      
      const sessionWithOTP = {
        ...sessionData,
        otpCode,
        otpExpiry,
      };
      
      const session = await storage.createSession(sessionWithOTP);
      res.json(session);
    } catch (error) {
      res.status(400).json({ error: 'Invalid session data' });
    }
  });

  // OTP verification route
  app.post('/api/sessions/:id/verify-otp', async (req, res) => {
    try {
      const { otpCode, deviceId } = req.body;
      const session = await storage.getSession(req.params.id);
      
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      if (!session.otpCode || !session.otpExpiry) {
        return res.status(400).json({ error: 'OTP not configured for this session' });
      }
      
      if (new Date() > session.otpExpiry) {
        return res.status(400).json({ error: 'OTP has expired' });
      }
      
      if (session.otpCode !== otpCode) {
        return res.status(400).json({ error: 'Invalid OTP code' });
      }
      
      // Update device with session ID
      const device = await storage.updateDevice(deviceId, { 
        sessionId: session.id,
        status: 'connected'
      });
      
      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }
      
      res.json({ success: true, session, device });
    } catch (error) {
      res.status(400).json({ error: 'OTP verification failed' });
    }
  });

  // Generate new OTP for session
  app.post('/api/sessions/:id/regenerate-otp', async (req, res) => {
    try {
      const session = await storage.getSession(req.params.id);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
      
      const updatedSession = await storage.updateSession(req.params.id, {
        otpCode,
        otpExpiry
      });
      
      res.json(updatedSession);
    } catch (error) {
      res.status(400).json({ error: 'Failed to regenerate OTP' });
    }
  });

  app.get('/api/sessions/:id', async (req, res) => {
    const session = await storage.getSession(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json(session);
  });

  app.get('/api/sessions/:id/devices', async (req, res) => {
    const devices = await storage.getDevicesBySession(req.params.id);
    res.json(devices);
  });

  app.patch('/api/sessions/:id', async (req, res) => {
    try {
      const updates = req.body;
      const session = await storage.updateSession(req.params.id, updates);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      res.json(session);
    } catch (error) {
      res.status(400).json({ error: 'Invalid update data' });
    }
  });

  // Track management
  app.post('/api/tracks', async (req, res) => {
    try {
      const trackData = insertTrackSchema.parse(req.body);
      const track = await storage.createTrack(trackData);
      res.json(track);
    } catch (error) {
      res.status(400).json({ error: 'Invalid track data' });
    }
  });

  app.get('/api/sessions/:sessionId/tracks', async (req, res) => {
    const tracks = await storage.getTracksBySession(req.params.sessionId);
    res.json(tracks);
  });

  // Sync statistics
  app.get('/api/sessions/:sessionId/stats', async (req, res) => {
    const latencyStats = await storage.getLatencyStats(req.params.sessionId);
    const recentEvents = await storage.getSyncEventsBySession(req.params.sessionId, 10);
    
    res.json({
      latency: latencyStats,
      recentEvents
    });
  });

  return httpServer;
}
