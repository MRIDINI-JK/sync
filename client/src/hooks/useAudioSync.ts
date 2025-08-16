import { useState, useEffect, useRef } from "react";
import { type WebSocketMessage } from "@shared/schema";

interface UseAudioSyncReturn {
  isPlaying: boolean;
  currentTime: number;
  masterVolume: number;
  currentTrack: any;
  play: () => void;
  pause: () => void;
  setVolume: (volume: number) => void;
  seek: (time: number) => void;
}

export function useAudioSync(
  sessionId: string | null,
  socket: WebSocket | null
): UseAudioSyncReturn {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [masterVolume, setMasterVolume] = useState(75);
  const [currentTrack, setCurrentTrack] = useState<any>(null);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const syncIntervalRef = useRef<NodeJS.Timeout>();

  // Initialize audio element
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.crossOrigin = "anonymous";
      
      audioRef.current.addEventListener('loadeddata', () => {
        console.log('Audio loaded');
      });
      
      audioRef.current.addEventListener('timeupdate', () => {
        if (audioRef.current) {
          setCurrentTime(audioRef.current.currentTime * 1000); // Convert to milliseconds
        }
      });

      audioRef.current.addEventListener('ended', () => {
        setIsPlaying(false);
        setCurrentTime(0);
      });
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.removeEventListener('loadeddata', () => {});
        audioRef.current.removeEventListener('timeupdate', () => {});
        audioRef.current.removeEventListener('ended', () => {});
      }
    };
  }, []);

  // Handle WebSocket messages for audio sync
  useEffect(() => {
    if (!socket) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        
        switch (message.type) {
          case 'play':
            setIsPlaying(true);
            if (audioRef.current && message.data?.currentTime !== undefined) {
              audioRef.current.currentTime = message.data.currentTime / 1000;
              audioRef.current.play().catch(console.error);
            }
            break;
            
          case 'pause':
            setIsPlaying(false);
            if (audioRef.current) {
              audioRef.current.pause();
            }
            break;
            
          case 'seek':
            if (audioRef.current && message.data?.time !== undefined) {
              audioRef.current.currentTime = message.data.time / 1000;
              setCurrentTime(message.data.time);
            }
            break;
            
          case 'track_change':
            if (message.data?.track) {
              setCurrentTrack(message.data.track);
              if (audioRef.current && message.data.track.filePath) {
                audioRef.current.src = message.data.track.filePath;
                audioRef.current.load();
              }
            }
            break;
            
          case 'sync_response':
            if (message.data) {
              setIsPlaying(message.data.isPlaying);
              setMasterVolume(message.data.masterVolume);
              if (message.data.currentTrackId !== currentTrack?.id) {
                // Request track info if different
              }
            }
            break;
        }
      } catch (error) {
        console.error('Error handling audio sync message:', error);
      }
    };

    socket.addEventListener('message', handleMessage);
    
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket, currentTrack]);

  // Send sync request periodically
  useEffect(() => {
    if (socket?.readyState === WebSocket.OPEN && sessionId) {
      // Send initial sync request
      socket.send(JSON.stringify({
        type: 'sync_request',
        sessionId,
        timestamp: Date.now()
      }));

      // Set up periodic sync requests
      syncIntervalRef.current = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({
            type: 'sync_request',
            sessionId,
            timestamp: Date.now()
          }));
        }
      }, 5000); // Sync every 5 seconds
    }

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [socket, sessionId]);

  // Audio control functions
  const play = () => {
    if (socket?.readyState === WebSocket.OPEN && sessionId) {
      const currentTimeMs = audioRef.current ? audioRef.current.currentTime * 1000 : 0;
      
      socket.send(JSON.stringify({
        type: 'play',
        sessionId,
        data: { currentTime: currentTimeMs },
        timestamp: Date.now()
      }));
    }
  };

  const pause = () => {
    if (socket?.readyState === WebSocket.OPEN && sessionId) {
      socket.send(JSON.stringify({
        type: 'pause',
        sessionId,
        timestamp: Date.now()
      }));
    }
  };

  const setVolume = (volume: number) => {
    setMasterVolume(volume);
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
    
    if (socket?.readyState === WebSocket.OPEN && sessionId) {
      socket.send(JSON.stringify({
        type: 'volume_change',
        sessionId,
        data: { volume },
        timestamp: Date.now()
      }));
    }
  };

  const seek = (time: number) => {
    if (socket?.readyState === WebSocket.OPEN && sessionId) {
      socket.send(JSON.stringify({
        type: 'seek',
        sessionId,
        data: { time },
        timestamp: Date.now()
      }));
    }
  };

  return {
    isPlaying,
    currentTime,
    masterVolume,
    currentTrack,
    play,
    pause,
    setVolume,
    seek
  };
}
