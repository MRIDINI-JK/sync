import { useState } from "react";
import { type Device } from "@shared/schema";

interface DeviceGridProps {
  devices: Device[];
  gridSize: string;
  viewType: "grid" | "circle";
  sessionId: string | null;
  onPositionAssign: (deviceId: string, position: { x: number; y: number }) => void;
}

interface GridPosition {
  x: number;
  y: number;
  device?: Device;
}

export default function DeviceGrid({ 
  devices, 
  gridSize, 
  viewType, 
  sessionId, 
  onPositionAssign 
}: DeviceGridProps) {
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  
  const getGridDimensions = () => {
    switch (gridSize) {
      case "3x3": return 3;
      case "5x5": return 5;
      case "7x7": return 7;
      default: return 5;
    }
  };

  const dimensions = getGridDimensions();
  const centerPosition = Math.floor(dimensions / 2);

  // Generate grid positions
  const generateGridPositions = (): GridPosition[] => {
    const positions: GridPosition[] = [];
    
    for (let y = 0; y < dimensions; y++) {
      for (let x = 0; x < dimensions; x++) {
        const device = devices.find(d => 
          d.position && 
          d.position.x === x && 
          d.position.y === y &&
          d.position.gridSize === gridSize
        );
        
        positions.push({ x, y, device });
      }
    }
    
    return positions;
  };

  const gridPositions = generateGridPositions();
  const unassignedDevices = devices.filter(d => 
    !d.position || 
    d.position.gridSize !== gridSize ||
    d.status === 'pending'
  );

  const handleGridClick = (position: GridPosition) => {
    if (selectedDevice && !position.device) {
      onPositionAssign(selectedDevice.id, { x: position.x, y: position.y });
      setSelectedDevice(null);
    } else if (position.device) {
      // Show device details or allow repositioning
      setSelectedDevice(position.device);
    }
  };

  const renderAudioVisualization = () => (
    <div className="flex space-x-1 mt-2">
      {[1, 2, 3, 4].map((_, i) => (
        <div
          key={i}
          className="w-1 bg-brand-secondary rounded animate-waveform"
          style={{
            height: `${Math.random() * 16 + 8}px`,
            animationDelay: `${i * 0.1}s`
          }}
        />
      ))}
    </div>
  );

  const renderGridCell = (position: GridPosition, index: number) => {
    const isCenter = position.x === centerPosition && position.y === centerPosition;
    const isSelected = selectedDevice?.id === position.device?.id;
    
    if (isCenter) {
      // Main device position
      return (
        <div
          key={index}
          className="aspect-square border-2 border-brand-primary bg-brand-primary/10 rounded-lg flex flex-col items-center justify-center"
        >
          <div className="w-10 h-10 bg-brand-primary rounded-full flex items-center justify-center mb-2">
            <i className="fas fa-laptop text-white"></i>
          </div>
          <p className="text-xs font-medium text-brand-primary">Main Device</p>
        </div>
      );
    }

    if (position.device) {
      const statusColor = position.device.status === 'connected' ? 'green' : 
                         position.device.status === 'pending' ? 'amber' : 'gray';
      
      return (
        <div
          key={index}
          className={`aspect-square border-2 border-${statusColor}-500 bg-${statusColor}-500/10 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-${statusColor}-500/20 transition-all group ${isSelected ? 'ring-2 ring-brand-secondary' : ''}`}
          onClick={() => handleGridClick(position)}
        >
          <div className={`w-8 h-8 bg-${statusColor}-500 rounded-full flex items-center justify-center mb-2`}>
            <i className="fas fa-mobile text-white text-sm"></i>
          </div>
          <p className="text-xs font-medium text-center truncate max-w-full px-1">
            {position.device.name.split(' ')[0]}
          </p>
          {position.device.status === 'connected' && renderAudioVisualization()}
          {position.device.status === 'pending' && (
            <p className="text-xs text-amber-400 mt-1">Pending</p>
          )}
        </div>
      );
    }

    // Empty cell
    const isHighlighted = selectedDevice && !position.device;
    
    return (
      <div
        key={index}
        className={`aspect-square border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center cursor-pointer group transition-colors ${
          isHighlighted ? 'hover:border-brand-secondary border-brand-secondary/50' : 'hover:border-brand-secondary'
        }`}
        onClick={() => handleGridClick(position)}
      >
        <div className={`transition-colors ${isHighlighted ? 'text-brand-secondary' : 'text-gray-500 group-hover:text-brand-secondary'}`}>
          <i className="fas fa-plus text-lg"></i>
        </div>
      </div>
    );
  };

  if (viewType === "circle") {
    // TODO: Implement circular view
    return (
      <div className="flex-1 p-8 overflow-auto">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-gray-400">Circle view coming soon...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-8 overflow-auto">
      <div className="max-w-4xl mx-auto">
        
        {/* Position Labels */}
        <div className="grid grid-cols-3 gap-4 mb-8 text-center text-sm text-gray-400">
          <div>Rear Left</div>
          <div>Rear Center</div>
          <div>Rear Right</div>
        </div>

        {/* Grid */}
        <div 
          className={`grid gap-4 aspect-square max-w-2xl mx-auto`}
          style={{ gridTemplateColumns: `repeat(${dimensions}, minmax(0, 1fr))` }}
        >
          {gridPositions.map(renderGridCell)}
        </div>

        {/* Position Labels */}
        <div className="grid grid-cols-3 gap-4 mt-8 text-center text-sm text-gray-400">
          <div>Front Left</div>
          <div>Front Center</div>
          <div>Front Right</div>
        </div>

        {/* Unassigned Devices */}
        {unassignedDevices.length > 0 && (
          <div className="mt-8 bg-surface-card rounded-lg p-6">
            <h3 className="font-semibold mb-4">Unassigned Devices</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {unassignedDevices.map((device) => (
                <div
                  key={device.id}
                  className={`bg-surface-light rounded-lg p-3 cursor-pointer transition-all hover:bg-gray-500 ${
                    selectedDevice?.id === device.id ? 'ring-2 ring-brand-secondary' : ''
                  }`}
                  onClick={() => setSelectedDevice(device)}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center">
                      <i className="fas fa-mobile text-white text-sm"></i>
                    </div>
                    <div>
                      <p className="font-medium text-sm">{device.name}</p>
                      <p className="text-xs text-gray-400">Click to select</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {selectedDevice && (
              <p className="text-sm text-brand-secondary mt-4">
                Selected: {selectedDevice.name}. Click on an empty grid position to assign.
              </p>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="mt-8 bg-surface-card rounded-lg p-6">
          <h3 className="font-semibold mb-3 flex items-center">
            <i className="fas fa-lightbulb mr-2 text-yellow-500"></i>
            Instructions
          </h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-300">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-brand-primary rounded-full flex items-center justify-center text-white text-xs font-bold mt-0.5">1</div>
              <div>
                <p className="font-medium">Connect Devices</p>
                <p className="text-gray-400">Have friends scan QR code or join WiFi network</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-brand-primary rounded-full flex items-center justify-center text-white text-xs font-bold mt-0.5">2</div>
              <div>
                <p className="font-medium">Position Devices</p>
                <p className="text-gray-400">Click grid positions to assign devices spatially</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-brand-primary rounded-full flex items-center justify-center text-white text-xs font-bold mt-0.5">3</div>
              <div>
                <p className="font-medium">Start Music</p>
                <p className="text-gray-400">Play audio and enjoy synchronized surround sound</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-brand-primary rounded-full flex items-center justify-center text-white text-xs font-bold mt-0.5">4</div>
              <div>
                <p className="font-medium">Fine-tune</p>
                <p className="text-gray-400">Adjust individual device volumes and positions</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
