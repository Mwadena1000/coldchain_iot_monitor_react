/**
 * Device Overview Card
 * Live temperature, safe-range bar, and key hardware diagnostics.
 */

import React from 'react';
import {
  Wifi,
  WifiOff,
  BatteryWarning,
  Battery,
  Zap,
  ZapOff,
  DoorClosed,
  DoorOpen,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Device, ColdChainAlert } from '../../types';

interface DeviceOverviewCardProps {
  device: Device;
  activeAlerts: ColdChainAlert[];
  onSelectDevice: (deviceId: string) => void;
  onOpenSimLabForDevice: (deviceId: string) => void;
}

const STATUS_STYLES: Record<Device['deviceStatus'], { pill: string; dot: string; label: string }> = {
  NORMAL: { pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', label: 'Normal' },
  WARNING: { pill: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500', label: 'Warning' },
  CRITICAL: { pill: 'bg-red-50 text-red-700', dot: 'bg-red-500 animate-pulse', label: 'Critical' },
  SENSOR_FAULT: { pill: 'bg-purple-50 text-purple-700', dot: 'bg-purple-500', label: 'Sensor fault' },
  OFFLINE: { pill: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', label: 'Offline' },
};

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: string; warn?: boolean }> = ({ icon, label, value, warn }) => (
  <div className="flex items-center gap-2 min-w-0">
    <span className="shrink-0">{icon}</span>
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400 leading-none">{label}</p>
      <p className={`text-xs font-medium truncate mt-0.5 ${warn ? 'text-red-600' : 'text-slate-700'}`}>{value}</p>
    </div>
  </div>
);

export const DeviceOverviewCard: React.FC<DeviceOverviewCardProps> = ({
  device,
  activeAlerts,
  onSelectDevice,
  onOpenSimLabForDevice,
}) => {
  const hasActiveAlert = activeAlerts.some(a => a.deviceId === device.deviceId && a.status !== 'RESOLVED');
  const temp = device.currentTemperature;
  const status = STATUS_STYLES[device.deviceStatus] ?? STATUS_STYLES.OFFLINE;

  // Range bar positioning (normalized between -4°C and 14°C)
  const rangeMin = -4;
  const rangeMax = 14;
  const getPct = (val: number) => Math.max(0, Math.min(100, ((val - rangeMin) / (rangeMax - rangeMin)) * 100));
  const safeLeftPct = getPct(device.minimumTemperature);
  const safeWidthPct = getPct(device.maximumTemperature) - safeLeftPct;
  const currentTempPct = temp !== null ? getPct(temp) : null;

  const tempColor =
    temp === null
      ? 'text-purple-600'
      : temp > device.criticalHighTemperature || temp < device.criticalLowTemperature
        ? 'text-red-600'
        : temp > device.maximumTemperature || temp < device.minimumTemperature
          ? 'text-amber-600'
          : 'text-slate-900';

  return (
    <div
      className={`bg-white rounded-xl border flex flex-col transition-shadow hover:shadow-md ${
        hasActiveAlert ? 'border-amber-300' : 'border-slate-200'
      }`}
    >
      {/* Header */}
      <div className="p-5 pb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900 text-sm truncate">{device.deviceName}</h3>
          <p className="text-sm text-slate-500 mt-0.5 truncate">
            {device.location} · <span className="font-mono">{device.deviceId}</span>
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-medium shrink-0 ${status.pill}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>

      {/* Temperature */}
      <div className="px-5 space-y-3">
        <div className="flex items-end justify-between">
          <div className="flex items-baseline gap-1">
            {temp !== null ? (
              <>
                <span className={`text-4xl font-semibold tracking-tight tabular-nums ${tempColor}`}>{temp.toFixed(1)}</span>
                <span className="text-sm font-medium text-slate-400">°C</span>
              </>
            ) : (
              <span className="text-xl font-semibold text-purple-600">No reading</span>
            )}
          </div>
          <span className="text-[11px] text-slate-400">
            Safe {device.minimumTemperature.toFixed(0)}–{device.maximumTemperature.toFixed(0)}°C
          </span>
        </div>

        <div className="relative h-1.5 bg-slate-100 rounded-full">
          <div
            className="absolute top-0 bottom-0 bg-emerald-200 rounded-full"
            style={{ left: `${safeLeftPct}%`, width: `${safeWidthPct}%` }}
          />
          {currentTempPct !== null && (
            <div
              className="absolute top-1/2 w-3 h-3 -ml-1.5 -translate-y-1/2 rounded-full bg-white border-2 border-slate-900 transition-all duration-300"
              style={{ left: `${currentTempPct}%` }}
              title={`Current reading: ${temp?.toFixed(2)}°C`}
            />
          )}
        </div>

        <p className="text-[11px] text-slate-400 truncate">
          {device.medications.slice(0, 3).join(' · ')}
          {device.medications.length > 3 && ` +${device.medications.length - 3}`}
        </p>
      </div>

      {/* Diagnostics */}
      <div className="mx-5 mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-x-4 gap-y-3">
        <Stat
          icon={device.connectivityStatus === 'ONLINE'
            ? <Wifi className="w-4 h-4 text-emerald-500" />
            : <WifiOff className="w-4 h-4 text-slate-400" />}
          label="Network"
          value={device.connectivityStatus === 'ONLINE' ? 'Online' : 'Offline'}
        />
        <Stat
          icon={device.powerStatus === 'MAINS_AC'
            ? <Zap className="w-4 h-4 text-blue-500" />
            : <ZapOff className="w-4 h-4 text-red-500" />}
          label="Power"
          value={device.powerStatus === 'MAINS_AC' ? 'AC grid' : 'Battery backup'}
          warn={device.powerStatus !== 'MAINS_AC'}
        />
        <Stat
          icon={device.batteryPercentage > 50
            ? <Battery className="w-4 h-4 text-emerald-500" />
            : <BatteryWarning className={`w-4 h-4 ${device.batteryPercentage > 20 ? 'text-amber-500' : 'text-red-500'}`} />}
          label="Battery"
          value={`${device.batteryPercentage}%`}
          warn={device.batteryPercentage <= 20}
        />
        <Stat
          icon={device.doorOpen
            ? <DoorOpen className="w-4 h-4 text-amber-500" />
            : <DoorClosed className="w-4 h-4 text-slate-400" />}
          label="Door"
          value={device.doorOpen ? 'Open' : 'Closed'}
          warn={device.doorOpen}
        />
      </div>

      {device.offlineBuffer.length > 0 && (
        <div className="mx-5 mt-4 text-[11px] bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg">
          {device.offlineBuffer.length} readings buffered offline, pending sync
        </div>
      )}

      {/* Footer */}
      <div className="mt-auto pt-4">
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
            <Clock className="w-3 h-3" />
            {new Date(device.lastReadingTimestamp).toLocaleTimeString()}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onOpenSimLabForDevice(device.deviceId)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
            >
              Simulate
            </button>
            <button
              onClick={() => onSelectDevice(device.deviceId)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
            >
              Details
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
