/**
 * Left Sidebar Navigation
 * Primary app navigation, hardware/test tools, and live simulation status.
 * Collapses into an off-canvas drawer on small screens.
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
  Cpu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ColdChainAlert } from '../types';

export type ActiveTab = 'dashboard' | 'devices' | 'alerts' | 'analytics' | 'simulation_lab' | 'settings';

export const TAB_META: Record<ActiveTab, { label: string; subtitle: string }> = {
  dashboard: { label: 'Dashboard', subtitle: 'Live overview of the cold-chain fleet' },
  devices: { label: 'Devices', subtitle: 'Monitored refrigeration units' },
  alerts: { label: 'Alerts', subtitle: 'Excursions, faults and acknowledgments' },
  analytics: { label: 'Analytics', subtitle: 'Temperature trends and compliance' },
  simulation_lab: { label: 'Simulation Lab', subtitle: 'Fault injection and test scenarios' },
  settings: { label: 'Settings', subtitle: 'Thresholds and system preferences' },
};

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  activeAlerts: ColdChainAlert[];
  isRunning: boolean;
  onOpenHardwareBridge: () => void;
  onOpenTestRunner: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  activeAlerts,
  isRunning,
  onOpenHardwareBridge,
  onOpenTestRunner,
  isMobileOpen,
  onCloseMobile,
}) => {
  const unresolvedAlertCount = activeAlerts.filter(a => a.status !== 'RESOLVED').length;

  const navItems: { id: ActiveTab; icon: React.ElementType; badge?: number }[] = [
    { id: 'dashboard', icon: LayoutDashboard },
    { id: 'devices', icon: Server },
    { id: 'alerts', icon: AlertTriangle, badge: unresolvedAlertCount > 0 ? unresolvedAlertCount : undefined },
    { id: 'analytics', icon: TrendingUp },
    { id: 'simulation_lab', icon: FlaskConical },
    { id: 'settings', icon: SettingsIcon },
  ];

  const handleNav = (tab: ActiveTab) => {
    onTabChange(tab);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden transition-opacity ${
          isMobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onCloseMobile}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 transition-transform duration-200 lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              <ThermometerSnowflake className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-sm text-white tracking-tight">ColdChain IoT</p>
              <p className="text-[11px] text-slate-400">Rural Clinic Monitor</p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Menu</p>
            <ul className="space-y-1">
              {navItems.map(item => {
                const isActive = activeTab === item.id;
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span className="flex-1 text-left">{TAB_META[item.id].label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={`min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full text-[11px] font-bold ${
                            isActive ? 'bg-white text-blue-700' : 'bg-red-500 text-white'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Tools</p>
            <ul className="space-y-1">
              <li>
                <button
                  onClick={() => { onOpenHardwareBridge(); onCloseMobile(); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <Cpu className="w-[18px] h-[18px] shrink-0" />
                  <span>ESP32 Hardware</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => { onOpenTestRunner(); onCloseMobile(); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <ShieldCheck className="w-[18px] h-[18px] shrink-0" />
                  <span>Unit Tests</span>
                </button>
              </li>
            </ul>
          </div>
        </nav>

        {/* Status footer */}
        <div className="p-4 border-t border-slate-800 shrink-0">
          <div className="rounded-lg bg-slate-800/60 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span className="text-xs font-semibold text-slate-200">
                {isRunning ? 'Simulation running' : 'Simulation paused'}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">Simulated environment · not for clinical use</p>
          </div>
        </div>
      </aside>
    </>
  );
};
