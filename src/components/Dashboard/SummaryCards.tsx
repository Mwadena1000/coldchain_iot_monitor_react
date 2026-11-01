/**
 * Dashboard Dynamic Metric Summary Cards
 * Calculates totals, operational states, active alerts, and availability percentage.
 */

import React from 'react';
import { Server, Wifi, AlertTriangle, AlertOctagon, Bell, CheckCircle } from 'lucide-react';
import { Device, ColdChainAlert } from '../../types';

interface SummaryCardsProps {
  devices: Device[];
  alerts: ColdChainAlert[];
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ devices, alerts }) => {
  const totalDevices = devices.length;
  const onlineDevices = devices.filter(d => d.connectivityStatus === 'ONLINE').length;
  const warningDevices = devices.filter(d => d.deviceStatus === 'WARNING').length;
  const criticalDevices = devices.filter(d => d.deviceStatus === 'CRITICAL' || d.deviceStatus === 'SENSOR_FAULT').length;
  const activeAlertsCount = alerts.filter(a => a.status !== 'RESOLVED').length;

  // Availability = (online & non-critical devices) / totalDevices * 100
  const functionalDevices = devices.filter(d => d.connectivityStatus === 'ONLINE' && d.deviceStatus !== 'CRITICAL' && d.deviceStatus !== 'SENSOR_FAULT').length;
  const systemAvailability = totalDevices > 0 ? ((functionalDevices / totalDevices) * 100).toFixed(1) : '100.0';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {/* Total Devices */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider">Total Devices</span>
          <Server className="w-4 h-4 text-slate-400" />
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{totalDevices}</span>
          <span className="text-[10px] text-slate-400 font-medium">Refrigerators</span>
        </div>
      </div>

      {/* Online Devices */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider">Online Fleet</span>
          <Wifi className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">{onlineDevices}</span>
          <span className="text-[10px] text-slate-400 font-medium font-mono">{onlineDevices}/{totalDevices} link</span>
        </div>
      </div>

      {/* Warning State */}
      <div className={`bg-white p-3.5 rounded-xl border shadow-xs flex flex-col justify-between ${
        warningDevices > 0 ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200/80'
      }`}>
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider">Warning</span>
          <AlertTriangle className={`w-4 h-4 ${warningDevices > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className={`text-2xl font-bold font-mono tabular-nums ${warningDevices > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
            {warningDevices}
          </span>
          <span className="text-[10px] text-slate-400 font-medium font-mono">2-8°C breach</span>
        </div>
      </div>

      {/* Critical State */}
      <div className={`bg-white p-3.5 rounded-xl border shadow-xs flex flex-col justify-between ${
        criticalDevices > 0 ? 'border-red-300 bg-red-50/20' : 'border-slate-200/80'
      }`}>
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider">Critical</span>
          <AlertOctagon className={`w-4 h-4 ${criticalDevices > 0 ? 'text-red-500 animate-pulse' : 'text-slate-400'}`} />
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className={`text-2xl font-bold font-mono tabular-nums ${criticalDevices > 0 ? 'text-red-600' : 'text-slate-900'}`}>
            {criticalDevices}
          </span>
          <span className="text-[10px] text-slate-400 font-medium font-mono">&gt;10°C / &lt;-1°C</span>
        </div>
      </div>

      {/* Active Alerts */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider">Active Alerts</span>
          <Bell className="w-4 h-4 text-blue-500" />
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className={`text-2xl font-bold font-mono tabular-nums ${activeAlertsCount > 0 ? 'text-blue-600' : 'text-slate-900'}`}>
            {activeAlertsCount}
          </span>
          <span className="text-[10px] text-slate-400 font-medium">Unresolved</span>
        </div>
      </div>

      {/* System Availability */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider">Availability</span>
          <CheckCircle className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{systemAvailability}%</span>
          <span className="text-[10px] text-emerald-600 font-medium">Operational</span>
        </div>
      </div>
    </div>
  );
};
