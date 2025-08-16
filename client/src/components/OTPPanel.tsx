import { useState } from "react";
import { Copy, RefreshCw, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

interface OTPPanelProps {
  session: any;
  sessionId: string | null;
  onShowQR: () => void;
  onRefreshSession: () => void;
}

export default function OTPPanel({ session, sessionId, onShowQR, onRefreshSession }: OTPPanelProps) {
  const [isRegenerating, setIsRegenerating] = useState(false);

  const copyOTP = () => {
    if (session?.otpCode) {
      navigator.clipboard.writeText(session.otpCode);
      toast({
        title: "OTP Copied",
        description: "6-digit code copied to clipboard",
      });
    }
  };

  const regenerateOTP = async () => {
    if (!sessionId) return;
    
    setIsRegenerating(true);
    try {
      const response = await fetch(`/api/sessions/${sessionId}/regenerate-otp`, { 
        method: 'POST' 
      });
      
      if (response.ok) {
        onRefreshSession();
        toast({
          title: "OTP Regenerated",
          description: "New 6-digit code generated",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to regenerate OTP",
        variant: "destructive",
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  if (!session?.otpCode) {
    return null;
  }

  const otpExpiry = session.otpExpiry ? new Date(session.otpExpiry) : null;
  const isExpired = otpExpiry && otpExpiry < new Date();

  return (
    <Card className="bg-surface-card border-gray-600">
      <CardHeader className="pb-3">
        <CardTitle className="text-white text-base">Device Connection</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <p className="text-sm text-gray-400 mb-2">6-Digit OTP Code</p>
          <div className={`text-2xl font-mono font-bold tracking-widest px-4 py-3 rounded-lg ${
            isExpired ? 'text-red-400 bg-red-900/20' : 'text-brand-secondary bg-surface-light'
          }`}>
            {session.otpCode}
          </div>
          {otpExpiry && (
            <p className={`text-xs mt-2 ${isExpired ? 'text-red-400' : 'text-gray-500'}`}>
              {isExpired ? 'Expired' : `Expires: ${otpExpiry.toLocaleTimeString()}`}
            </p>
          )}
        </div>
        
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={copyOTP}
              variant="outline"
              size="sm"
              className="border-gray-500 text-white hover:bg-surface-light"
            >
              <Copy className="w-3 h-3 mr-1" />
              Copy
            </Button>
            
            <Button
              onClick={regenerateOTP}
              variant="outline"
              size="sm"
              disabled={isRegenerating}
              className="border-gray-500 text-white hover:bg-surface-light"
            >
              <RefreshCw className={`w-3 h-3 mr-1 ${isRegenerating ? 'animate-spin' : ''}`} />
              New
            </Button>
          </div>
          
          <Button
            onClick={onShowQR}
            className="w-full bg-brand-secondary hover:bg-brand-secondary/90"
            size="sm"
          >
            <QrCode className="w-3 h-3 mr-2" />
            Show QR Code
          </Button>
        </div>
        
        <div className="text-xs text-gray-500 space-y-1">
          <p>• Share this code with devices to connect</p>
          <p>• Code expires in 10 minutes</p>
        </div>
      </CardContent>
    </Card>
  );
}