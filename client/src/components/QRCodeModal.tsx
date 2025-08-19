
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import React from "react";

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: string | null;
}

export default function QRCodeModal({ isOpen, onClose, sessionId }: QRCodeModalProps) {
  const [lanIp, setLanIp] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      fetch("/api/lan-ip")
        .then(res => res.json())
        .then(data => {
          if (data.ip) setLanIp(data.ip);
        })
        .catch(() => setLanIp(null));
    }
  }, [isOpen]);

  const participantUrl = lanIp && sessionId
    ? `http://${lanIp}:5173/participant?session=${sessionId}`
    : `${window.location.origin}/participant?session=${sessionId}`;
  const hostAddress = lanIp || window.location.host;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-surface-card text-white border border-gray-600 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-center">Connect New Device</DialogTitle>
        </DialogHeader>
        <div className="text-center">
          <p className="text-gray-400 mb-6">Scan this QR code with your phone to join the audio session</p>
          {/* QR Code Placeholder - In a real app, use a QR code library */}
          <div className="w-48 h-48 bg-white rounded-lg mx-auto mb-6 flex items-center justify-center">
            <div className="text-black text-xs font-mono text-center">
              <div className="mb-2">[QR CODE]</div>
              <div className="text-xs break-all">{participantUrl}</div>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-400 mb-2">Or visit this URL:</p>
              <div className="bg-surface-light rounded-lg p-3">
                <code className="text-sm text-brand-secondary break-all">{participantUrl}</code>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-400 mb-2">Network Address:</p>
              <div className="bg-surface-light rounded-lg p-3">
                <code className="text-sm text-brand-secondary">{hostAddress}</code>
              </div>
            </div>
          </div>
          <button
            className="mt-6 bg-brand-primary hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
