import { type Device } from "@shared/schema";

interface DevicePanelProps {
  devices: Device[];
  currentTrack: any;
  isPlaying: boolean;
  currentTime: number;
  masterVolume: number;
  onPlay: () => void;
  onPause: () => void;
  onVolumeChange: (volume: number) => void;
  onDeviceMute: (deviceId: string, isMuted: boolean) => void;
  onDeviceVolumeChange: (deviceId: string, volume: number) => void;
  onAddDevice: () => void;
}

export default function DevicePanel({
  devices,
  currentTrack,
  isPlaying,
  currentTime,
  masterVolume,
  onPlay,
  onPause,
  onVolumeChange,
  onDeviceMute,
  onDeviceVolumeChange,
  onAddDevice
}: DevicePanelProps) {

  const formatTime = (milliseconds: number) => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const connectedDevices = devices.filter(d => d.status === 'connected');
  const pendingDevices = devices.filter(d => d.status === 'pending');

  return (
    <aside className="w-80 bg-surface-card border-r border-gray-600 flex flex-col">
      
      {/* Device Management Section */}
      <div className="p-6 border-b border-gray-600">
        <h2 className="text-lg font-semibold mb-4 flex items-center">
          <i className="fas fa-mobile-alt mr-2 text-brand-secondary"></i>
          Connected Devices
        </h2>
        
        <div className="space-y-3">
          {/* Connected Devices */}
          {connectedDevices.map((device) => (
            <div key={device.id} className="bg-surface-light rounded-lg p-3 border border-green-500/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                    <i className="fas fa-mobile text-white text-sm"></i>
                  </div>
                  <div>
                    <p className="font-medium text-sm">{device.name}</p>
                    <p className="text-xs text-gray-400">
                      {device.position ? `${device.position.x}, ${device.position.y}` : 'Not positioned'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-16 h-1 bg-gray-600 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-brand-secondary"
                      style={{ width: `${device.volume}%` }}
                    ></div>
                  </div>
                  <button 
                    className={`transition-colors ${device.isMuted ? 'text-red-400' : 'text-gray-400 hover:text-white'}`}
                    onClick={() => onDeviceMute(device.id, !device.isMuted)}
                  >
                    <i className={`fas ${device.isMuted ? 'fa-volume-mute' : 'fa-volume-up'} text-xs`}></i>
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Pending Devices */}
          {pendingDevices.map((device) => (
            <div key={device.id} className="bg-surface-light rounded-lg p-3 border border-amber-500/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center animate-pulse">
                    <i className="fas fa-mobile text-white text-sm"></i>
                  </div>
                  <div>
                    <p className="font-medium text-sm">{device.name}</p>
                    <p className="text-xs text-amber-400">Pending Assignment</p>
                  </div>
                </div>
                <div className="text-amber-500">
                  <i className="fas fa-clock text-sm"></i>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add Device Button */}
        <button 
          className="w-full mt-4 bg-gradient-to-r from-brand-primary to-brand-secondary text-white py-2 px-4 rounded-lg hover:shadow-lg transition-all duration-200 flex items-center justify-center space-x-2"
          onClick={onAddDevice}
        >
          <i className="fas fa-plus"></i>
          <span>Add Device</span>
        </button>
      </div>

      {/* Audio Controls Section */}
      <div className="p-6 flex-1">
        <h2 className="text-lg font-semibold mb-4 flex items-center">
          <i className="fas fa-music mr-2 text-brand-secondary"></i>
          Audio Controls
        </h2>

        {/* Now Playing */}
        <div className="bg-surface-light rounded-lg p-4 mb-6">
          <div className="w-full h-32 bg-gradient-to-br from-brand-primary to-brand-secondary rounded-lg mb-3 flex items-center justify-center">
            <i className="fas fa-music text-white text-2xl"></i>
          </div>
          
          <div className="text-center">
            <p className="font-semibold text-sm">
              {currentTrack?.title || "No Track Playing"}
            </p>
            <p className="text-xs text-gray-400">
              {currentTrack?.artist || "Select a track to begin"}
            </p>
          </div>

          {/* Progress Bar */}
          {currentTrack && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(currentTrack.duration || 0)}</span>
              </div>
              <div className="w-full h-1 bg-gray-600 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-brand-secondary transition-all duration-300"
                  style={{ 
                    width: currentTrack.duration ? `${(currentTime / currentTrack.duration) * 100}%` : '0%'
                  }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Playback Controls */}
        <div className="flex justify-center space-x-4 mb-6">
          <button className="w-12 h-12 bg-surface-light hover:bg-gray-500 rounded-full flex items-center justify-center transition-colors">
            <i className="fas fa-step-backward text-lg"></i>
          </button>
          
          <button 
            className="w-16 h-16 bg-gradient-to-r from-brand-primary to-brand-secondary hover:shadow-lg rounded-full flex items-center justify-center transition-all duration-200"
            onClick={isPlaying ? onPause : onPlay}
          >
            <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'} text-xl text-white`}></i>
          </button>
          
          <button className="w-12 h-12 bg-surface-light hover:bg-gray-500 rounded-full flex items-center justify-center transition-colors">
            <i className="fas fa-step-forward text-lg"></i>
          </button>
        </div>

        {/* Master Volume */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium">Master Volume</label>
            <span className="text-sm text-gray-400">{masterVolume}%</span>
          </div>
          <div className="flex items-center space-x-3">
            <i className="fas fa-volume-down text-gray-400"></i>
            <div className="flex-1">
              <input
                type="range"
                min="0"
                max="100"
                value={masterVolume}
                onChange={(e) => onVolumeChange(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
              />
            </div>
            <i className="fas fa-volume-up text-gray-400"></i>
          </div>
        </div>

        {/* Sync Status */}
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-green-400">Audio Synchronized</span>
            </div>
            <span className="text-xs text-gray-400">~15ms</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
