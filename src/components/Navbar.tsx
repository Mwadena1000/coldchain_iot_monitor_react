/**
 * Slate Navy Navigation Header
 * Adheres to 3-zone contract, responsive mobile/desktop layout,
 * and quick simulation state toggles.
 */

import React from 'react';
import { 
  ThermometerSnowflake, 
  LayoutDashboard, 
  Server, 
  AlertTriangle, 
  TrendingUp, 
  FlaskConical, 
  Settings as SettingsIcon,
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Cpu, 
  ShieldCheck 
} from 'lucide-react';
import { ColdChainAlert, SimulationSettings } from '../types';

export type ActiveTab = 'dashboard' | 'devices' | 'alerts' | 'analytics' | 'simulation_lab' | 'settings';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  isRunning: boolean;
  onTogglePlayPause: () => void;
  settings: SimulationSettings;
  onToggleSound: () => void;
  onChangeSpeed: (multiplier: number) => void;
  activeAlerts: ColdChainAlert[];
  onOpenHardwareBridge: () => void;
  onOpenTestRunner: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  isRunning,
  onTogglePlayPause,
  settings,
  onToggleSound,
  onChangeSpeed,
  activeAlerts,
  onOpenHardwareBridge,
  onOpenTestRunner,
}) => {
  const unresolvedAlertCount = activeAlerts.filter(a => a.status !== 'RESOLVED').length;

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'devices', label: 'Devices', icon: <Server className="w-4 h-4" /> },
    { 
      id: 'alerts', 
      label: 'Alerts', 
      icon: <AlertTriangle className="w-4 h-4" />, 
      badge: unresolvedAlertCount > 0 ? unresolvedAlertCount : undefined 
    },
    { id: 'analytics', label: 'Analytics', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'simulation_lab', label: 'Simulation Lab', icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-white shadow-md">
      {/* Simulation Academic Banner Notice */}
      <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-1 text-center text-[11px] text-amber-300 font-medium">
        <span>⚠️ SIMULATION ENVIRONMENT · NON-CLINICAL VALIDATION · WHO EPI THERMAL TESTBED</span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 h-15">
        {/* Zone 1: Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs">
            <ThermometerSnowflake className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-white whitespace-nowrap">
              ColdChain IoT
            </span>
            <span className="hidden sm:inline text-slate-400 text-xs ml-2 font-normal">
              Rural Clinic Monitor
            </span>
          </div>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors relative ${
                  isActive 
                    ? 'bg-slate-800 text-white shadow-inner' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.2 bg-red-500 text-white text-[10px] font-bold rounded-full animate-pulse">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Simulation Controls & Hardware Modals */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Simulation Speed Pill Toggle */}
          <div className="hidden sm:flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-[11px] font-mono">
            {[1, 2, 5, 10].map(s => (
              <button
                key={s}
                onClick={() => onChangeSpeed(s)}
                className={`px-1.5 py-0.5 rounded transition-colors ${
                  settings.simulationSpeedMultiplier === s 
                    ? 'bg-blue-600 text-white font-bold' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title={`Run simulation at ${s}x speed`}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* Sound Mute Toggle */}
          <button
            onClick={onToggleSound}
            className={`p-1.5 rounded-lg border transition-colors ${
              settings.soundAlertsEnabled 
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white' 
                : 'bg-slate-800/40 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
            title={settings.soundAlertsEnabled ? 'Acoustic alarm enabled' : 'Acoustic alarm muted'}
          >
            {settings.soundAlertsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* ESP32 Blueprint Button */}
          <button
            onClick={onOpenHardwareBridge}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
            title="Open ESP32 Hardware Schematic & Firmware"
          >
            <Cpu className="w-3.5 h-3.5 text-blue-400" />
            <span>ESP32 Node</span>
          </button>

          {/* Test Suite Runner Button */}
          <button
            onClick={onOpenTestRunner}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
            title="Run 12 Automated Unit Tests"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Tests</span>
          </button>

          {/* Master Play/Pause Simulation Button */}
          <button
            onClick={onTogglePlayPause}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm ${
              isRunning 
                ? 'bg-amber-600 hover:bg-amber-700 text-white' 
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Start</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Secondary Navigation Row */}
      <div className="lg:hidden flex items-center justify-around border-t border-slate-800 bg-slate-900/95 py-2 px-1 overflow-x-auto">
        {navItems.map(item => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded text-[11px] font-medium transition-colors relative shrink-0 ${
                isActive ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="absolute top-0 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
};
