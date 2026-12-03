/**
 * Dashboard Summary Cards
 * Totals, operational states, active alerts and availability.
 */

import React from 'react';
import { Server, Wifi, AlertTriangle, AlertOctagon, Bell, CheckCircle } from 'lucide-react';
import { Device, ColdChainAlert } from '../../types';

interface SummaryCardsProps {
  devices: Device[];
  alerts: ColdChainAlert[];
}

type Tone = 'slate' | 'emerald' | 'amber' | 'red' | 'blue';

const toneStyles: Record<Tone, { icon: string; value: string }> = {
  slate: { icon: 'bg-slate-100 text-slate-600', value: 'text-slate-900' },
  emerald: { icon: 'bg-emerald-50 text-emerald-600', value: 'text-slate-900' },
  amber: { icon: 'bg-amber-50 text-amber-600', value: 'text-amber-600' },
  red: { icon: 'bg-red-50 text-red-600', value: 'text-red-600' },
  blue: { icon: 'bg-blue-50 text-blue-600', value: 'text-blue-600' },
};

const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  hint: string;
  icon: React.ElementType;
  tone: Tone;
  highlight?: boolean;
}> = ({ label, value, hint, icon: Icon, tone, highlight }) => {
  const styles = toneStyles[highlight ? tone : tone === 'amber' || tone === 'red' || tone === 'blue' ? 'slate' : tone];
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${styles.icon}`}>
          <Icon className="w-4 h-4" />
        </span>
      </div>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${styles.value}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>
    </div>
  );
};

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
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      <StatCard label="Total devices" value={totalDevices} hint="Refrigerators" icon={Server} tone="slate" />
      <StatCard label="Online" value={onlineDevices} hint={`${onlineDevices} of ${totalDevices} connected`} icon={Wifi} tone="emerald" />
      <StatCard label="Warning" value={warningDevices} hint="Outside 2–8°C" icon={AlertTriangle} tone="amber" highlight={warningDevices > 0} />
      <StatCard label="Critical" value={criticalDevices} hint="Above 10°C / below -1°C" icon={AlertOctagon} tone="red" highlight={criticalDevices > 0} />
      <StatCard label="Active alerts" value={activeAlertsCount} hint="Unresolved" icon={Bell} tone="blue" highlight={activeAlertsCount > 0} />
      <StatCard label="Availability" value={`${systemAvailability}%`} hint="Operational units" icon={CheckCircle} tone="emerald" />
    </div>
  );
};
