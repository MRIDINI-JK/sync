import { useState } from "react";
import { Link } from "wouter";
import { ChevronLeft, ChevronRight, Wifi, WifiOff, Shield, Users } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Settings() {
  const [personalHotspot, setPersonalHotspot] = useState(false);
  const [offlineMode, setOfflineMode] = useState(true);
  const [privateParty, setPrivateParty] = useState(true);

  // Detect if Android and hotspot creation is not supported
  const isAndroid = /Android/i.test(navigator.userAgent);
  const hotspotSupported = !isAndroid; // Simplified check

  return (
    <div className="bg-surface-dark text-white font-inter min-h-screen">
      {/* Header */}
      <header className="bg-surface-card border-b border-gray-600 px-6 py-4">
        <div className="flex items-center">
          <Link to="/">
            <button className="mr-4 p-2 hover:bg-surface-light rounded-lg transition-colors">
              <ChevronLeft className="w-6 h-6" />
            </button>
          </Link>
          <h1 className="text-xl font-semibold">Party Settings</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-6 space-y-6">
        
        {/* Personal Hotspot */}
        <Card className="bg-surface-card border-gray-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Wifi className="w-5 h-5 text-brand-secondary" />
                <CardTitle className="text-white">Personal Hotspot</CardTitle>
              </div>
              <Switch
                checked={personalHotspot && hotspotSupported}
                onCheckedChange={setPersonalHotspot}
                disabled={!hotspotSupported}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <CardDescription className="text-gray-400">
              {!hotspotSupported 
                ? "Your Android version does not allow us to create a hotspot."
                : "Create a WiFi hotspot for devices to connect directly to your party."
              }
            </CardDescription>
          </CardContent>
        </Card>

        {/* Offline Mode */}
        <Card className="bg-surface-card border-gray-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <WifiOff className="w-5 h-5 text-brand-secondary" />
                <CardTitle className="text-white">Offline mode</CardTitle>
              </div>
              <Switch
                checked={offlineMode}
                onCheckedChange={setOfflineMode}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <CardDescription className="text-gray-400">
              Enabling offline mode will prevent using your data so you will only be able to play music from your local library.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Private Party */}
        <Card className="bg-surface-card border-gray-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Shield className="w-5 h-5 text-brand-secondary" />
                <CardTitle className="text-white">Private party</CardTitle>
              </div>
              <Switch
                checked={privateParty}
                onCheckedChange={setPrivateParty}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <CardDescription className="text-gray-400">
              When "Private party" is enabled, only friends nearby will be able to find it.
            </CardDescription>
          </CardContent>
        </Card>

        {/* Guest Permissions */}
        <Card className="bg-surface-card border-gray-600 cursor-pointer hover:bg-surface-light/50 transition-colors">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Users className="w-5 h-5 text-brand-secondary" />
                <div>
                  <CardTitle className="text-white">Guest Permissions</CardTitle>
                  <CardDescription className="text-gray-400 mt-1">
                    Control what your guests can do in the party
                  </CardDescription>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
          </CardHeader>
        </Card>

        {/* Additional Settings */}
        <div className="space-y-4 pt-6">
          <h3 className="text-lg font-semibold text-white mb-4">Audio Settings</h3>
          
          <Card className="bg-surface-card border-gray-600">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-base">Auto Sync</CardTitle>
                <Switch defaultChecked />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <CardDescription className="text-gray-400">
                Automatically synchronize audio across all connected devices.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-surface-card border-gray-600">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-base">High Quality Audio</CardTitle>
                <Switch defaultChecked />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <CardDescription className="text-gray-400">
                Use higher bitrate for better audio quality (requires more bandwidth).
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-surface-card border-gray-600">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-base">Latency Compensation</CardTitle>
                <Switch defaultChecked />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <CardDescription className="text-gray-400">
                Automatically adjust timing to compensate for network delays.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Network Settings */}
        <div className="space-y-4 pt-6">
          <h3 className="text-lg font-semibold text-white mb-4">Network</h3>
          
          <Card className="bg-surface-card border-gray-600">
            <CardHeader>
              <CardTitle className="text-white text-base">Connection Method</CardTitle>
              <CardDescription className="text-gray-400">
                Current: WiFi Direct • {personalHotspot ? 'Hotspot Active' : 'Local Network'}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="bg-surface-card border-gray-600">
            <CardHeader>
              <CardTitle className="text-white text-base">Max Devices</CardTitle>
              <CardDescription className="text-gray-400">
                Maximum: 8 connected devices
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Reset Settings */}
        <div className="pt-8 pb-6">
          <button className="w-full bg-red-600 hover:bg-red-700 text-white py-3 px-4 rounded-lg font-medium transition-colors">
            Reset All Settings
          </button>
        </div>
      </div>
    </div>
  );
}