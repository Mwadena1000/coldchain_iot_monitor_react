/**
 * Slim top bar: page title + global simulation controls.
 * Navigation itself lives in the Sidebar.
 */

import React from 'react';
import { Menu, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { SimulationSettings } from '../types';
import { ActiveTab, TAB_META } from './Sidebar';

interface TopBarProps {
  activeTab: ActiveTab;
  isRunning: boolean;
  onTogglePlayPause: () => void;
  settings: SimulationSettings;
  onToggleSound: () => void;
  onChangeSpeed: (multiplier: number) => void;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  isRunning,
  onTogglePlayPause,
  settings,
  onToggleSound,
  onChangeSpeed,
  onOpenMobileMenu,
}) => {
  const meta = TAB_META[activeTab];

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/85 backdrop-blur border-b border-slate-200">
      <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-slate-900 truncate">{meta.label}</h1>
            <p className="hidden sm:block text-xs text-slate-500 truncate">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Speed */}
          <div className="hidden md:flex items-center bg-slate-100 rounded-lg p-0.5 text-xs font-medium">
            {[1, 2, 5, 10].map(s => (
              <button
                key={s}
                onClick={() => onChangeSpeed(s)}
                className={`px-2.5 py-1 rounded-md transition-colors tabular-nums ${
                  settings.simulationSpeedMultiplier === s
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title={`Run simulation at ${s}x speed`}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* Sound */}
          <button
            onClick={onToggleSound}
            className={`p-2 rounded-lg border transition-colors ${
              settings.soundAlertsEnabled
                ? 'border-slate-200 text-slate-600 hover:bg-slate-50'
                : 'border-slate-200 text-slate-400 hover:bg-slate-50'
            }`}
            title={settings.soundAlertsEnabled ? 'Sound alarms on' : 'Sound alarms muted'}
          >
            {settings.soundAlertsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Play / Pause */}
          <button
            onClick={onTogglePlayPause}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
              isRunning
                ? 'bg-slate-900 hover:bg-slate-800 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isRunning ? 'Pause' : 'Start'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
