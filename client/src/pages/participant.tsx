import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useWebSocket } from "@/hooks/useWebSocket";
import { type Device, type WebSocketMessage } from "@shared/schema";
import { toast } from "@/hooks/use-toast";

export default function Participant() {
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<"connecting" | "connected" | "assigned" | "playing">("connecting");
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);

  // Get session ID from URL parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlSessionId = urlParams.get('session');
    if (urlSessionId) {
      setSessionId(urlSessionId);
    }
  }, []);

  // Register device mutation
  const registerDeviceMutation = useMutation({
    mutationFn: async (deviceData: { name: string; type: string; sessionId: string }) => {
      const response = await apiRequest("POST", "/api/devices", deviceData);
      return response.json();
    },
    onSuccess: (device: Device) => {
      setDeviceId(device.id);
      setStatus("connected");
      toast({
        title: "Connected",
        description: "Successfully joined the audio session!",
      });
    },
  });

  // WebSocket connection
  const { socket, sendMessage } = useWebSocket({
    onMessage: (message: WebSocketMessage) => {
      switch (message.type) {
        case 'position_assigned':
          if (message.deviceId === deviceId) {
            setPosition(message.data?.position);
            setStatus("assigned");
            toast({
              title: "Position Assigned",
              description: `You are now positioned at ${message.data?.position?.x}, ${message.data?.position?.y}`,
            });
          }
          break;
        case 'play':
          setStatus("playing");
          // Handle audio play
          break;
        case 'pause':
          setStatus("assigned");
          // Handle audio pause
          break;
        case 'volume_change':
          if (message.deviceId === deviceId) {
            // Handle volume change for this device
          }
          break;
      }
    }
  });

  // Register device when session ID is available
  useEffect(() => {
    if (sessionId && !deviceId) {
      const deviceInfo = {
        name: `${navigator.platform} ${navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Device'}`,
        type: navigator.userAgent.includes('Mobile') ? "mobile" : "desktop",
        sessionId: sessionId
      };
      
      registerDeviceMutation.mutate(deviceInfo);
    }
  }, [sessionId, deviceId]);

  // Send device connected message when WebSocket is ready
  useEffect(() => {
    if (socket?.readyState === WebSocket.OPEN && deviceId) {
      sendMessage({
        type: 'device_connected',
        deviceId,
        timestamp: Date.now()
      });
    }
  }, [socket?.readyState, deviceId, sendMessage]);

  const getStatusColor = () => {
    switch (status) {
      case "connecting": return "text-yellow-500";
      case "connected": return "text-blue-500";
      case "assigned": return "text-green-500";
      case "playing": return "text-purple-500";
      default: return "text-gray-500";
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case "connecting": return "fa-circle-notch fa-spin";
      case "connected": return "fa-link";
      case "assigned": return "fa-map-marker-alt";
      case "playing": return "fa-play";
      default: return "fa-question";
    }
  };

  const getStatusMessage = () => {
    switch (status) {
      case "connecting": return "Connecting to session...";
      case "connected": return "Connected! Waiting for position assignment...";
      case "assigned": return "Position assigned! Ready to play audio.";
      case "playing": return "Playing synchronized audio.";
      default: return "Unknown status";
    }
  };

  if (!sessionId) {
    return (
      <div className="bg-surface-dark text-white font-inter min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-exclamation text-white text-2xl"></i>
          </div>
          <h1 className="text-2xl font-bold mb-2">Invalid Session</h1>
          <p className="text-gray-400">No session ID provided in URL.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface-dark text-white font-inter min-h-screen">
      {/* Header */}
      <header className="bg-surface-card border-b border-gray-600 px-6 py-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-brand-primary to-brand-secondary rounded-lg flex items-center justify-center">
            <i className="fas fa-mobile-alt text-white text-lg"></i>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">SyncSound</h1>
            <p className="text-sm text-gray-400">Participant Device</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex items-center justify-center min-h-screen p-8">
        <div className="max-w-md w-full text-center">
          {/* Status Circle */}
          <div className="w-32 h-32 bg-surface-card rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-gray-600">
            <i className={`fas ${getStatusIcon()} ${getStatusColor()} text-3xl`}></i>
          </div>

          {/* Status Text */}
          <h2 className="text-2xl font-bold mb-2">
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </h2>
          <p className="text-gray-400 mb-8">
            {getStatusMessage()}
          </p>

          {/* Position Info */}
          {position && (
            <div className="bg-surface-card rounded-lg p-4 mb-6">
              <h3 className="font-semibold mb-2">Your Position</h3>
              <div className="flex justify-center space-x-4 text-sm text-gray-300">
                <span>X: {position.x}</span>
                <span>Y: {position.y}</span>
              </div>
            </div>
          )}

          {/* Device Info */}
          <div className="bg-surface-card rounded-lg p-4">
            <h3 className="font-semibold mb-2">Device Info</h3>
            <div className="text-sm text-gray-300 space-y-1">
              <p>Session: {sessionId}</p>
              {deviceId && <p>Device ID: {deviceId.slice(0, 8)}...</p>}
              <p>Type: {navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'}</p>
            </div>
          </div>

          {/* Instructions */}
          <div className="mt-8 text-sm text-gray-400">
            <p>Keep this page open and wait for the main controller to assign your position in the audio grid.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
