/**
 * Device Overview Card for Cold-Chain Dashboard
 * Renders real-time telemetry, visual temperature range bar,
 * battery health, door state, and hardware diagnostics.
 */

import React from 'react';
import { 
  Wifi, 
  WifiOff, 
  BatteryCharging, 
  BatteryWarning, 
  Battery, 
  Zap, 
  ZapOff, 
  DoorClosed, 
  DoorOpen, 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2, 
  Clock, 
  Activity,
  ArrowRight
} from 'lucide-react';
import { Device, ColdChainAlert } from '../../types';

interface DeviceOverviewCardProps {
  device: Device;
  activeAlerts: ColdChainAlert[];
  onSelectDevice: (deviceId: string) => void;
  onOpenSimLabForDevice: (deviceId: string) => void;
}

export const DeviceOverviewCard: React.FC<DeviceOverviewCardProps> = ({
  device,
  activeAlerts,
  onSelectDevice,
  onOpenSimLabForDevice,
}) => {
  const deviceAlerts = activeAlerts.filter(a => a.deviceId === device.deviceId && a.status !== 'RESOLVED');
  const hasActiveAlert = deviceAlerts.length > 0;
  const temp = device.currentTemperature;

  // Status Styling Config
  const getStatusBadge = () => {
    switch (device.deviceStatus) {
      case 'NORMAL':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
          label: 'NORMAL',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
        };
      case 'WARNING':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500',
          label: 'WARNING',
          icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />,
        };
      case 'CRITICAL':
        return {
          bg: 'bg-red-50 text-red-700 border-red-200',
          dot: 'bg-red-500 animate-pulse',
          label: 'CRITICAL',
          icon: <AlertOctagon className="w-3.5 h-3.5 text-red-600" />,
        };
      case 'SENSOR_FAULT':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500',
          label: 'SENSOR FAULT',
          icon: <AlertTriangle className="w-3.5 h-3.5 text-purple-600" />,
        };
      case 'OFFLINE':
      default:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-300',
          dot: 'bg-slate-400',
          label: 'OFFLINE',
          icon: <WifiOff className="w-3.5 h-3.5 text-slate-500" />,
        };
    }
  };

  const statusBadge = getStatusBadge();

  // Range bar positioning (normalized between -4°C and 14°C)
  const rangeMin = -4;
  const rangeMax = 14;
  const totalSpan = rangeMax - rangeMin;
  const getPct = (val: number) => Math.max(0, Math.min(100, ((val - rangeMin) / totalSpan) * 100));

  const safeLeftPct = getPct(device.minimumTemperature);
  const safeWidthPct = getPct(device.maximumTemperature) - safeLeftPct;
  const currentTempPct = temp !== null ? getPct(temp) : null;

  return (
    <div className={`bg-white rounded-xl border shadow-xs transition-all hover:shadow-md flex flex-col justify-between ${
      hasActiveAlert ? 'border-amber-300 ring-1 ring-amber-300/60' : 'border-slate-200/80'
    }`}>
      {/* Card Header */}
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900 text-sm">{device.deviceName}</h3>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                {device.deviceId}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{device.location}</p>
          </div>

          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${statusBadge.bg}`}>
            {statusBadge.icon}
            <span>{statusBadge.label}</span>
          </div>
        </div>

        {/* Medication Tags (WHO EPI storage contents) */}
        <div className="flex flex-wrap gap-1 mt-2.5 text-[10px] text-slate-500">
          <span className="font-semibold text-slate-400">Stored:</span>
          {device.medications.slice(0, 3).map((med, idx) => (
            <span key={idx} className="bg-slate-50 border border-slate-200/60 px-1.5 py-0.2 rounded text-slate-600">
              {med}
            </span>
          ))}
          {device.medications.length > 3 && (
            <span className="text-slate-400">+{device.medications.length - 3} more</span>
          )}
        </div>
      </div>

      {/* Card Body: Live Temperature Reading & Gauges */}
      <div className="p-4 space-y-4">
        {/* Big Temperature Display */}
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Core Temperature
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              {temp !== null ? (
                <>
                  <span className={`text-3xl font-extrabold font-mono tracking-tight tabular-nums ${
                    temp > device.maximumTemperature || temp < device.minimumTemperature 
                      ? temp > device.criticalHighTemperature || temp < device.criticalLowTemperature
                        ? 'text-red-600'
                        : 'text-amber-600'
                      : 'text-slate-900'
                  }`}>
                    {temp.toFixed(1)}
                  </span>
                  <span className="text-base font-bold text-slate-500">°C</span>
                </>
              ) : (
                <span className="text-2xl font-bold font-mono text-purple-600">SENSOR FAULT</span>
              )}
            </div>
          </div>

          <div className="text-right text-xs">
            <span className="text-slate-400 block text-[11px]">Safe Range</span>
            <span className="font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
              {device.minimumTemperature.toFixed(1)}°C - {device.maximumTemperature.toFixed(1)}°C
            </span>
          </div>
        </div>

        {/* Visual Temperature Range Bar */}
        <div className="space-y-1">
          <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
            {/* Safe WHO Zone Highlight */}
            <div 
              className="absolute top-0 bottom-0 bg-emerald-400/40 border-x border-emerald-500/50"
              style={{ left: `${safeLeftPct}%`, width: `${safeWidthPct}%` }}
              title={`Safe Operational Range: ${device.minimumTemperature}°C to ${device.maximumTemperature}°C`}
            />

            {/* Current Temperature Needle */}
            {currentTempPct !== null && (
              <div 
                className="absolute top-0 bottom-0 w-2 -ml-1 rounded-full bg-slate-900 shadow-sm transition-all duration-300"
                style={{ left: `${currentTempPct}%` }}
                title={`Current reading: ${temp?.toFixed(2)}°C`}
              />
            )}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400 px-0.5">
            <span>-4°C</span>
            <span className="text-emerald-600 font-semibold">2°C</span>
            <span className="text-emerald-600 font-semibold">8°C</span>
            <span>14°C</span>
          </div>
        </div>

        {/* Telemetry Hardware Diagnostics Badges */}
        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
          {/* Connectivity Status */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 border border-slate-200/60">
            {device.connectivityStatus === 'ONLINE' ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
            <div className="truncate">
              <span className="text-[10px] text-slate-400 block leading-none">Network</span>
              <span className={`text-[11px] font-semibold leading-tight ${
                device.connectivityStatus === 'ONLINE' ? 'text-emerald-700' : 'text-slate-600'
              }`}>
                {device.connectivityStatus}
              </span>
            </div>
          </div>

          {/* Power Status */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 border border-slate-200/60">
            {device.powerStatus === 'MAINS_AC' ? (
              <Zap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            ) : (
              <ZapOff className="w-3.5 h-3.5 text-red-500 shrink-0" />
            )}
            <div className="truncate">
              <span className="text-[10px] text-slate-400 block leading-none">Power Source</span>
              <span className={`text-[11px] font-semibold leading-tight ${
                device.powerStatus === 'MAINS_AC' ? 'text-slate-800' : 'text-red-600 font-bold'
              }`}>
                {device.powerStatus === 'MAINS_AC' ? 'AC Grid' : 'Battery Backup'}
              </span>
            </div>
          </div>

          {/* Battery Level */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 border border-slate-200/60">
            {device.batteryPercentage > 50 ? (
              <Battery className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : device.batteryPercentage > 20 ? (
              <BatteryWarning className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            ) : (
              <BatteryWarning className="w-3.5 h-3.5 text-red-500 shrink-0 animate-pulse" />
            )}
            <div>
              <span className="text-[10px] text-slate-400 block leading-none">Battery</span>
              <span className="text-[11px] font-mono font-semibold text-slate-800 tabular-nums">
                {device.batteryPercentage}%
              </span>
            </div>
          </div>

          {/* Door Status */}
          <div className={`flex items-center gap-1.5 p-1.5 rounded-lg border ${
            device.doorOpen ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-slate-50 border-slate-200/60 text-slate-700'
          }`}>
            {device.doorOpen ? (
              <DoorOpen className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            ) : (
              <DoorClosed className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <div>
              <span className="text-[10px] text-slate-400 block leading-none">Door</span>
              <span className={`text-[11px] font-semibold leading-tight ${device.doorOpen ? 'text-amber-700 font-bold' : 'text-slate-700'}`}>
                {device.doorOpen ? 'OPEN (Heat)' : 'Closed'}
              </span>
            </div>
          </div>
        </div>

        {/* Offline Buffer Warning if offline */}
        {device.offlineBuffer.length > 0 && (
          <div className="flex items-center justify-between text-[11px] bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md border border-blue-200">
            <span>Offline Flash Buffer:</span>
            <span className="font-mono font-bold">{device.offlineBuffer.length} samples pending sync</span>
          </div>
        )}
      </div>

      {/* Card Footer Actions */}
      <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
          <Clock className="w-3 h-3" />
          <span>{new Date(device.lastReadingTimestamp).toLocaleTimeString()}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenSimLabForDevice(device.deviceId)}
            className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
          >
            Simulate
          </button>
          <button
            onClick={() => onSelectDevice(device.deviceId)}
            className="flex items-center gap-1 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-semibold shadow-2xs transition-colors"
          >
            <span>Details</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
