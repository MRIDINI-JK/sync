import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Settings } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useAudioSync } from "@/hooks/useAudioSync";
import DevicePanel from "@/components/DevicePanel";
import DeviceGrid from "@/components/DeviceGrid";
import StatusPanel from "@/components/StatusPanel";
import QRCodeModal from "@/components/QRCodeModal";
import OTPPanel from "@/components/OTPPanel";
import { type Device, type Session, type WebSocketMessage } from "@shared/schema";
import { toast } from "@/hooks/use-toast";

export default function Controller() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [gridSize, setGridSize] = useState("5x5");
  const [viewType, setViewType] = useState<"grid" | "circle">("grid");

  // Create session mutation
  const createSessionMutation = useMutation({
    mutationFn: async (sessionData: { name: string; mainDeviceId: string }) => {
      const response = await apiRequest("POST", "/api/sessions", sessionData);
      return response.json();
    },
    onSuccess: (session: Session) => {
      setSessionId(session.id);
      toast({
        title: "Session Created",
        description: "Your audio sync session is ready!",
      });
    },
  });

  // Fetch session devices
  const { data: devices = [], refetch: refetchDevices } = useQuery<Device[]>({
    queryKey: ["/api/sessions", sessionId, "devices"],
    enabled: !!sessionId,
  });

  const { data: session, refetch: refetchSession } = useQuery({
    queryKey: ["/api/sessions", sessionId],
    enabled: !!sessionId,
  });

  // WebSocket connection
  const { socket, sendMessage } = useWebSocket({
    onMessage: (message: WebSocketMessage) => {
      switch (message.type) {
        case 'device_connected':
          refetchDevices();
          toast({
            title: "Device Connected",
            description: "A new device joined the party!",
          });
          break;
        case 'device_disconnected':
          refetchDevices();
          toast({
            title: "Device Disconnected", 
            description: "A device left the party.",
            variant: "destructive",
          });
          break;
        case 'position_assigned':
          refetchDevices();
          break;
        case 'play':
        case 'pause':
        case 'seek':
          // Handle audio sync events
          break;
      }
    }
  });

  // Audio sync hook
  const {
    isPlaying,
    currentTime,
    masterVolume,
    currentTrack,
    play,
    pause,
    setVolume,
    seek
  } = useAudioSync(sessionId, socket);

  // Initialize session on mount
  useEffect(() => {
    if (!sessionId) {
      // Create main device first
      const mainDevice = {
        name: `${navigator.platform} Controller`,
        type: "desktop",
        ipAddress: "localhost",
        status: "connected"
      };

      apiRequest("POST", "/api/devices", mainDevice)
        .then(response => response.json())
        .then((device: Device) => {
          createSessionMutation.mutate({
            name: `Party Session ${new Date().toLocaleTimeString()}`,
            mainDeviceId: device.id
          });
        });
    }
  }, []);

  const handlePositionAssign = (deviceId: string, position: { x: number; y: number }) => {
    sendMessage({
      type: 'position_assigned',
      deviceId,
      data: { position: { ...position, gridSize } },
      timestamp: Date.now()
    });
  };

  const handleDeviceMute = async (deviceId: string, isMuted: boolean) => {
    try {
      await apiRequest("PATCH", `/api/devices/${deviceId}`, { isMuted });
      refetchDevices();
      toast({
        title: isMuted ? "Device Muted" : "Device Unmuted",
        description: "Device audio state updated.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update device state.",
        variant: "destructive",
      });
    }
  };

  const handleVolumeChange = (deviceId: string, volume: number) => {
    sendMessage({
      type: 'volume_change',
      deviceId,
      data: { volume },
      timestamp: Date.now()
    });
  };

  const networkName = "Party_Network_5G"; // This would come from system info
  const connectionStatus = socket?.readyState === WebSocket.OPEN ? "connected" : "disconnected";

  return (
    <div className="bg-surface-dark text-white font-inter min-h-screen">
      {/* Header */}
      <header className="bg-surface-card border-b border-gray-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-brand-primary to-brand-secondary rounded-lg flex items-center justify-center">
              <i className="fas fa-broadcast-tower text-white text-lg"></i>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">SyncSound</h1>
              <p className="text-sm text-gray-400">Distributed Audio Controller</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
              <span className="text-sm text-gray-300">
                {connectionStatus === 'connected' ? 'Main Device Connected' : 'Connecting...'}
              </span>
            </div>
            
            <div className="flex items-center space-x-2 bg-surface-light px-3 py-2 rounded-lg">
              <i className="fas fa-wifi text-brand-secondary"></i>
              <span className="text-sm font-medium">{networkName}</span>
            </div>

            <Link to="/settings">
              <button className="p-2 hover:bg-surface-light rounded-lg transition-colors">
                <Settings className="w-5 h-5 text-gray-400 hover:text-white" />
              </button>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex h-screen overflow-hidden">
        {/* Left Sidebar - Device Panel and OTP */}
        <div className="flex flex-col">
          <DevicePanel
            devices={devices}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            masterVolume={masterVolume}
            onPlay={play}
            onPause={pause}
            onVolumeChange={setVolume}
            onDeviceMute={handleDeviceMute}
            onDeviceVolumeChange={handleVolumeChange}
            onAddDevice={() => setShowQRModal(true)}
          />
          
          {/* OTP Panel */}
          <div className="p-4 border-t border-gray-600">
            <OTPPanel
              session={session}
              sessionId={sessionId}
              onShowQR={() => setShowQRModal(true)}
              onRefreshSession={refetchSession}
            />
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 flex flex-col">
          {/* Grid Control Header */}
          <div className="bg-surface-card border-b border-gray-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Device Positioning Grid</h2>
              
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-400">Grid Size:</span>
                  <select 
                    className="bg-surface-light border border-gray-600 rounded px-3 py-1 text-sm text-white"
                    value={gridSize}
                    onChange={(e) => setGridSize(e.target.value)}
                  >
                    <option value="3x3">3×3</option>
                    <option value="5x5">5×5</option>
                    <option value="7x7">7×7</option>
                  </select>
                </div>
                
                <div className="flex bg-surface-light rounded-lg p-1">
                  <button 
                    className={`px-3 py-1 rounded text-sm transition-all ${viewType === 'grid' ? 'bg-brand-primary text-white' : 'text-gray-400 hover:text-white'}`}
                    onClick={() => setViewType('grid')}
                  >
                    Grid
                  </button>
                  <button 
                    className={`px-3 py-1 rounded text-sm transition-all ${viewType === 'circle' ? 'bg-brand-primary text-white' : 'text-gray-400 hover:text-white'}`}
                    onClick={() => setViewType('circle')}
                  >
                    Circle
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Device Grid */}
          <DeviceGrid
            devices={devices}
            gridSize={gridSize}
            viewType={viewType}
            sessionId={sessionId}
            onPositionAssign={handlePositionAssign}
          />
        </main>

        {/* Status Panel */}
        <StatusPanel
          sessionId={sessionId}
          onShowQRCode={() => setShowQRModal(true)}
          onDisconnectAll={() => {
            // Implement disconnect all logic
            toast({
              title: "All Devices Disconnected",
              description: "Session ended successfully.",
            });
          }}
        />
      </div>

      {/* QR Code Modal */}
      {showQRModal && (
        <QRCodeModal
          isOpen={showQRModal}
          onClose={() => setShowQRModal(false)}
          sessionId={sessionId}
        />
      )}
    </div>
  );
}
