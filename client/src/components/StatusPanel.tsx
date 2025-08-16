import { useQuery } from "@tanstack/react-query";

interface StatusPanelProps {
  sessionId: string | null;
  onShowQRCode: () => void;
  onDisconnectAll: () => void;
}

export default function StatusPanel({ sessionId, onShowQRCode, onDisconnectAll }: StatusPanelProps) {
  
  // Fetch session statistics
  const { data: stats } = useQuery({
    queryKey: ["/api/sessions", sessionId, "stats"],
    enabled: !!sessionId,
    refetchInterval: 2000, // Update every 2 seconds
  });

  const latency = (stats as any)?.latency || { average: 0, max: 0, min: 0 };
  const networkQuality = latency.average < 20 ? "Excellent" : 
                        latency.average < 40 ? "Good" : 
                        latency.average < 80 ? "Fair" : "Poor";

  const getNetworkBars = () => {
    if (latency.average < 20) return 5;
    if (latency.average < 40) return 4;
    if (latency.average < 80) return 3;
    if (latency.average < 120) return 2;
    return 1;
  };

  const networkBars = getNetworkBars();
  const syncAccuracy = latency.average < 20 ? 98.7 : 
                      latency.average < 40 ? 95.2 : 
                      latency.average < 80 ? 89.1 : 76.3;

  return (
    <aside className="w-72 bg-surface-card border-l border-gray-600 flex flex-col">
      
      {/* System Status */}
      <div className="p-6 border-b border-gray-600">
        <h2 className="text-lg font-semibold mb-4 flex items-center">
          <i className="fas fa-chart-line mr-2 text-brand-secondary"></i>
          System Status
        </h2>

        {/* Latency Monitor */}
        <div className="bg-surface-light rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Audio Latency</span>
            <span className={`text-sm ${latency.average < 20 ? 'text-green-400' : latency.average < 40 ? 'text-yellow-400' : 'text-red-400'}`}>
              ~{latency.average}ms
            </span>
          </div>
          <div className="w-full h-2 bg-gray-600 rounded-full overflow-hidden">
            <div 
              className={`h-full ${latency.average < 20 ? 'bg-green-500' : latency.average < 40 ? 'bg-yellow-500' : 'bg-red-500'}`}
              style={{ width: `${Math.min((latency.average / 100) * 100, 100)}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>0ms</span>
            <span>100ms</span>
          </div>
        </div>

        {/* Network Quality */}
        <div className="bg-surface-light rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Network Quality</span>
            <span className={`text-sm ${networkQuality === 'Excellent' ? 'text-green-400' : networkQuality === 'Good' ? 'text-yellow-400' : 'text-red-400'}`}>
              {networkQuality}
            </span>
          </div>
          <div className="flex space-x-1">
            {[1, 2, 3, 4, 5].map((bar) => (
              <div
                key={bar}
                className={`w-6 h-6 rounded ${bar <= networkBars ? 'bg-green-500' : 'bg-gray-600'}`}
              ></div>
            ))}
          </div>
        </div>

        {/* Sync Performance */}
        <div className="bg-surface-light rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Sync Performance</span>
            <span className="text-sm text-green-400">{syncAccuracy}%</span>
          </div>
          <div className="text-xs text-gray-400">
            <p>Buffer Health: <span className="text-green-400">Good</span></p>
            <p>Clock Drift: <span className="text-green-400">Minimal</span></p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-6 border-b border-gray-600">
        <h3 className="font-semibold mb-4">Quick Actions</h3>
        
        <div className="space-y-3">
          <button 
            className="w-full bg-surface-light hover:bg-gray-500 text-left px-4 py-3 rounded-lg transition-colors flex items-center space-x-3"
            onClick={onShowQRCode}
          >
            <i className="fas fa-qrcode text-brand-secondary"></i>
            <span className="text-sm">Show QR Code</span>
          </button>
          
          <button className="w-full bg-surface-light hover:bg-gray-500 text-left px-4 py-3 rounded-lg transition-colors flex items-center space-x-3">
            <i className="fas fa-sliders-h text-brand-secondary"></i>
            <span className="text-sm">Audio Calibration</span>
          </button>
          
          <button className="w-full bg-surface-light hover:bg-gray-500 text-left px-4 py-3 rounded-lg transition-colors flex items-center space-x-3">
            <i className="fas fa-download text-brand-secondary"></i>
            <span className="text-sm">Export Settings</span>
          </button>
          
          <button 
            className="w-full bg-red-600 hover:bg-red-700 text-left px-4 py-3 rounded-lg transition-colors flex items-center space-x-3"
            onClick={onDisconnectAll}
          >
            <i className="fas fa-power-off text-white"></i>
            <span className="text-sm text-white">Disconnect All</span>
          </button>
        </div>
      </div>

      {/* Audio Visualization */}
      <div className="p-6 flex-1">
        <h3 className="font-semibold mb-4">Audio Visualization</h3>
        
        {/* Real-time EQ Display */}
        <div className="bg-surface-light rounded-lg p-4">
          <div className="flex items-end justify-center space-x-1 h-24">
            {[20, 40, 60, 80, 100, 70, 50, 30].map((height, i) => (
              <div
                key={i}
                className="w-2 bg-brand-secondary rounded-t animate-waveform"
                style={{
                  height: `${height}%`,
                  animationDelay: `${i * 0.1}s`
                }}
              />
            ))}
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-2">
            <span>Bass</span>
            <span>Mid</span>
            <span>Treble</span>
          </div>
        </div>

        {/* Device Health Indicators */}
        <div className="mt-6">
          <h4 className="text-sm font-medium mb-3">Device Health</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">iPhone 14 Pro</span>
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">Galaxy S23</span>
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">Pixel 7</span>
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
                <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
