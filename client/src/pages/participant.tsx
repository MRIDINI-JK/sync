import { useState, useEffect } from "react";
import { Bell, QrCode, Wifi } from "lucide-react";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useAudioSync } from "@/hooks/useAudioSync";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { type Device, type WebSocketMessage } from "@shared/schema";
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Participant() {
  const [device, setDevice] = useState<Device | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [sessionId, setSessionId] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [isOtpDialogOpen, setIsOtpDialogOpen] = useState(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  
  const { socket, isConnected } = useWebSocket({
    onMessage: () => {} // Empty handler, we'll handle messages in useEffect
  });
  const { isPlaying, currentTime } = useAudioSync(device?.sessionId || null, socket);
  const [volume, setVolume] = useState(75);
  const [isMuted, setIsMuted] = useState(false);

  // OTP verification mutation
  const verifyOtpMutation = useMutation({
    mutationFn: async ({ sessionId, otpCode, deviceId }: { sessionId: string; otpCode: string; deviceId: string }) => {
      const response = await fetch(`/api/sessions/${sessionId}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otpCode, deviceId })
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to verify OTP');
      }
      return response.json();
    },
    onSuccess: (data) => {
      setDevice(data.device);
      setConnectionStatus('connected');
      setIsOtpDialogOpen(false);
      setOtpCode('');
      
      // Connect via WebSocket
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({
          type: 'device_connected',
          deviceId: data.device.id,
          timestamp: Date.now()
        }));
      }
      
      toast({
        title: "Connected!",
        description: "Successfully connected to the party via OTP!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Connection Failed",
        description: error.message || "Invalid OTP code. Please try again.",
        variant: "destructive",
      });
    }
  });

  useEffect(() => {
    if (socket && isConnected) {
      socket.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          
          switch (message.type) {
            case 'device_connected':
              if (message.deviceId === device?.id) {
                setConnectionStatus('connected');
                toast({
                  title: "Device Connected",
                  description: "You're now part of the party!",
                });
              } else {
                toast({
                  title: "New Device Joined",
                  description: "Another device joined the party.",
                });
              }
              break;
              
            case 'device_disconnected':
              if (message.deviceId === device?.id) {
                setConnectionStatus('disconnected');
                toast({
                  title: "Disconnected",
                  description: "You've been disconnected from the party.",
                  variant: "destructive",
                });
              } else {
                toast({
                  title: "Device Left",
                  description: "A device left the party.",
                });
              }
              break;

            case 'play':
            case 'pause':
              toast({
                title: message.type === 'play' ? "Music Started" : "Music Paused",
                description: `Playback ${message.type === 'play' ? 'started' : 'paused'} by controller.`,
              });
              break;
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };
    }
  }, [socket, isConnected, device?.id]);

  const handleOtpConnect = async () => {
    if (!sessionId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a session ID",
        variant: "destructive",
      });
      return;
    }

    setConnectionStatus('connecting');
    
    try {
      // Create participant device
      const deviceResponse = await fetch('/api/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${navigator.platform} Participant`,
          type: 'mobile',
        }),
      });
      
      if (!deviceResponse.ok) throw new Error('Failed to create device');
      const newDevice = await deviceResponse.json();
      
      // Verify OTP
      verifyOtpMutation.mutate({
        sessionId,
        otpCode,
        deviceId: newDevice.id
      });
      
    } catch (error) {
      console.error('Error connecting:', error);
      setConnectionStatus('disconnected');
      toast({
        title: "Connection Failed",
        description: "Could not create device. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleQrCodeConnect = async () => {
    // Placeholder for QR code scanning
    toast({
      title: "QR Scanner",
      description: "QR code scanning will be implemented here",
    });
  };

  return (
    <div className="bg-surface-dark text-white font-inter min-h-screen">
      {/* Header */}
      <header className="bg-surface-card border-b border-gray-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">SyncSound Participant</h1>
            <p className="text-sm text-gray-400">Join a party session</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' : 
                connectionStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' : 
                'bg-red-500'
              }`}></div>
              <span className="text-sm text-gray-300 capitalize">{connectionStatus}</span>
            </div>

            {/* OTP Connection Button */}
            <Dialog open={isOtpDialogOpen} onOpenChange={setIsOtpDialogOpen}>
              <DialogTrigger asChild>
                <button className="p-2 hover:bg-surface-light rounded-lg transition-colors">
                  <Bell className="w-6 h-6 text-brand-secondary" />
                </button>
              </DialogTrigger>
              <DialogContent className="bg-surface-card border-gray-600">
                <DialogHeader>
                  <DialogTitle className="text-white">Connect with OTP</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white">Session ID</label>
                    <Input
                      type="text"
                      value={sessionId}
                      onChange={(e) => setSessionId(e.target.value)}
                      placeholder="Enter session ID"
                      className="bg-surface-light border-gray-500 text-white"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white">6-Digit OTP Code</label>
                    <Input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      maxLength={6}
                      className="bg-surface-light border-gray-500 text-white text-center text-2xl tracking-widest"
                    />
                  </div>
                  
                  <Button
                    onClick={handleOtpConnect}
                    disabled={verifyOtpMutation.isPending || otpCode.length !== 6 || !sessionId.trim()}
                    className="w-full bg-brand-secondary hover:bg-brand-secondary/90"
                  >
                    {verifyOtpMutation.isPending ? 'Connecting...' : 'Connect'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* QR Code Scanner Button */}
            <button 
              onClick={handleQrCodeConnect}
              className="p-2 hover:bg-surface-light rounded-lg transition-colors"
            >
              <QrCode className="w-6 h-6 text-gray-400" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-md mx-auto p-6 space-y-6">
        {!device ? (
          <div className="space-y-4">
            <Card className="bg-surface-card border-gray-600">
              <CardHeader>
                <CardTitle className="text-white">Join Party</CardTitle>
                <CardDescription className="text-gray-400">
                  Connect to a party using OTP or QR code
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={() => setIsOtpDialogOpen(true)}
                  className="w-full bg-brand-secondary hover:bg-brand-secondary/90 flex items-center space-x-2"
                >
                  <Bell className="w-4 h-4" />
                  <span>Connect with OTP</span>
                </Button>
                
                <Button
                  onClick={handleQrCodeConnect}
                  variant="outline"
                  className="w-full border-gray-500 text-white hover:bg-surface-light flex items-center space-x-2"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Scan QR Code</span>
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-surface-card border-gray-600">
              <CardHeader>
                <CardTitle className="text-white text-base">How to Connect</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-gray-400">
                <div className="flex items-start space-x-3">
                  <Bell className="w-4 h-4 mt-0.5 text-brand-secondary" />
                  <div>
                    <p className="font-medium text-white">OTP Method</p>
                    <p>Get the 6-digit code from the main device and enter it here</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <QrCode className="w-4 h-4 mt-0.5 text-gray-400" />
                  <div>
                    <p className="font-medium text-white">QR Code Method</p>
                    <p>Scan the QR code displayed on the main device</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Connection Status */}
            <Card className="bg-surface-card border-gray-600">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">Connection Status</span>
                  <div className="flex items-center space-x-2">
                    <Wifi className={`w-4 h-4 ${connectionStatus === 'connected' ? 'text-green-400' : 'text-red-400'}`} />
                    <span className={`text-sm ${
                      connectionStatus === 'connected' ? 'text-green-400' : 
                      connectionStatus === 'connecting' ? 'text-yellow-400' : 
                      'text-red-400'
                    }`}>
                      {connectionStatus === 'connected' ? 'Connected to Party' : 
                       connectionStatus === 'connecting' ? 'Connecting...' : 
                       'Disconnected'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Audio Controls */}
            <Card className="bg-surface-card border-gray-600">
              <CardHeader>
                <CardTitle className="text-white">Audio Controls</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">Volume</span>
                  <div className="flex items-center space-x-2">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={volume}
                      onChange={(e) => setVolume(parseInt(e.target.value))}
                      className="w-24"
                    />
                    <span className="text-sm w-8 text-gray-400">{volume}%</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">Muted</span>
                  <Button
                    onClick={() => setIsMuted(!isMuted)}
                    variant={isMuted ? "destructive" : "outline"}
                    size="sm"
                  >
                    {isMuted ? 'Unmute' : 'Mute'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Playback Status */}
            <Card className="bg-surface-card border-gray-600">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">Playback</span>
                  <span className="text-sm text-gray-400">
                    {isPlaying ? 'Playing' : 'Paused'} • {Math.floor(currentTime / 1000)}s
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Device Info */}
            <Card className="bg-surface-card border-gray-600">
              <CardHeader>
                <CardTitle className="text-white text-base">Device Info</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-gray-400 space-y-1">
                <p>Name: {device.name}</p>
                <p>ID: {device.id}</p>
                <p>Position: {device.position ? `(${device.position.x}, ${device.position.y})` : 'Not assigned'}</p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}