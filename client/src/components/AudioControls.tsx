import { type Device } from "@shared/schema";

interface AudioControlsProps {
  devices: Device[];
  currentTrack: any;
  isPlaying: boolean;
  currentTime: number;
  masterVolume: number;
  onPlay: () => void;
  onPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
}

export default function AudioControls({
  devices,
  currentTrack,
  isPlaying,
  currentTime,
  masterVolume,
  onPlay,
  onPause,
  onPrevious,
  onNext,
  onSeek,
  onVolumeChange
}: AudioControlsProps) {

  const formatTime = (milliseconds: number) => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const percentage = parseInt(e.target.value);
    if (currentTrack?.duration) {
      const newTime = (percentage / 100) * currentTrack.duration;
      onSeek(newTime);
    }
  };

  const getProgressPercentage = () => {
    if (!currentTrack?.duration || currentTime === 0) return 0;
    return (currentTime / currentTrack.duration) * 100;
  };

  return (
    <div className="bg-surface-light rounded-lg p-4 mb-6">
      {/* Album Art Placeholder */}
      <div className="w-full h-32 bg-gradient-to-br from-brand-primary to-brand-secondary rounded-lg mb-3 flex items-center justify-center">
        <i className="fas fa-music text-white text-2xl"></i>
      </div>
      
      {/* Track Info */}
      <div className="text-center mb-4">
        <p className="font-semibold text-sm">
          {currentTrack?.title || "No Track Playing"}
        </p>
        <p className="text-xs text-gray-400">
          {currentTrack?.artist || "Select a track to begin"}
        </p>
      </div>

      {/* Progress Bar */}
      {currentTrack && (
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(currentTrack.duration || 0)}</span>
          </div>
          <div className="relative">
            <div className="w-full h-1 bg-gray-600 rounded-full overflow-hidden">
              <div 
                className="h-full bg-brand-secondary transition-all duration-300"
                style={{ width: `${getProgressPercentage()}%` }}
              ></div>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={getProgressPercentage()}
              onChange={handleSeek}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Playback Controls */}
      <div className="flex justify-center space-x-4 mb-6">
        <button 
          className="w-12 h-12 bg-surface-light hover:bg-gray-500 rounded-full flex items-center justify-center transition-colors"
          onClick={onPrevious}
        >
          <i className="fas fa-step-backward text-lg"></i>
        </button>
        
        <button 
          className="w-16 h-16 bg-gradient-to-r from-brand-primary to-brand-secondary hover:shadow-lg rounded-full flex items-center justify-center transition-all duration-200"
          onClick={isPlaying ? onPause : onPlay}
        >
          <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'} text-xl text-white`}></i>
        </button>
        
        <button 
          className="w-12 h-12 bg-surface-light hover:bg-gray-500 rounded-full flex items-center justify-center transition-colors"
          onClick={onNext}
        >
          <i className="fas fa-step-forward text-lg"></i>
        </button>
      </div>

      {/* Master Volume */}
      <div>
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
    </div>
  );
}
