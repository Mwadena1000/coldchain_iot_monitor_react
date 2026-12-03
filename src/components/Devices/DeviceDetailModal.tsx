/**
 * Device Detail & Deep Telemetry Inspection Modal
 * Shows live SVG chart, hardware sensors, power state, and simulation quick overrides.
 */

import React from 'react';
import { 
  X, 
  DoorClosed, 
  DoorOpen, 
  Zap, 
  ZapOff, 
  Wifi, 
  WifiOff, 
  ShieldCheck, 
  ShieldAlert, 
  Battery, 
  Clock, 
  Sliders, 
  Plus, 
  Minus,
  CheckCircle2,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { Device, TemperatureReading, ColdChainAlert } from '../../types';
import { TemperatureChart } from '../Analytics/TemperatureChart';

interface DeviceDetailModalProps {
  device: Device | null;
  readings: TemperatureReading[];
  alerts: ColdChainAlert[];
  onClose: () => void;
  onAdjustTemp: (deviceId: string, delta: number) => void;
  onToggleDoor: (deviceId: string) => void;
  onTogglePower: (deviceId: string) => void;
  onToggleSensor: (deviceId: string) => void;
  onToggleConnectivity: (deviceId: string) => void;
  onAcknowledgeAlert: (alertId: string) => void;
}

export const DeviceDetailModal: React.FC<DeviceDetailModalProps> = ({
  device,
  readings,
  alerts,
  onClose,
  onAdjustTemp,
  onToggleDoor,
  onTogglePower,
  onToggleSensor,
  onToggleConnectivity,
  onAcknowledgeAlert,
}) => {
  if (!device) return null;

  const deviceAlerts = alerts.filter(a => a.deviceId === device.deviceId && a.status !== 'RESOLVED');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-3 md:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white text-slate-900 border-b border-slate-200 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base leading-tight">{device.deviceName}</h3>
              <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                {device.deviceId}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{device.location}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Active Alerts Banner if any */}
          {deviceAlerts.length > 0 && (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Active Excursion Alerts ({deviceAlerts.length})</span>
              </div>
              {deviceAlerts.map(a => (
                <div key={a.alertId} className="flex items-center justify-between text-xs bg-white/80 p-2.5 rounded border border-amber-200">
                  <div>
                    <span className="font-bold text-slate-900">{a.message}</span>
                    <span className="text-slate-500 block text-[11px] font-mono mt-0.5">
                      Started: {new Date(a.startTime).toLocaleTimeString()} · Duration: {a.durationSeconds}s
                    </span>
                  </div>
                  {!a.acknowledged ? (
                    <button
                      onClick={() => onAcknowledgeAlert(a.alertId)}
                      className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold"
                    >
                      Acknowledge
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-semibold italic">Acknowledged</span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Quick Telemetry KPI Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 block">Temperature</span>
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {device.currentTemperature !== null ? `${device.currentTemperature.toFixed(2)}°C` : 'FAULT'}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Target: {device.targetTemperature.toFixed(1)}°C
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 block">Acceptable Range</span>
              <span className="text-sm font-bold font-mono text-emerald-700 block mt-1">
                {device.minimumTemperature.toFixed(1)}°C - {device.maximumTemperature.toFixed(1)}°C
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">WHO standard</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 block">Battery & Power</span>
              <div className="flex items-center gap-1.5 mt-1">
                <Battery className="w-4 h-4 text-emerald-600" />
                <span className="text-sm font-bold font-mono text-slate-900">{device.batteryPercentage}%</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                {device.powerStatus === 'MAINS_AC' ? 'Mains Grid AC' : 'Battery Inverter'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 block">Sensor Health</span>
              <div className="flex items-center gap-1 mt-1">
                {device.sensorStatus === 'OPERATIONAL' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-purple-600" />
                )}
                <span className="text-xs font-bold text-slate-900">{device.sensorStatus}</span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">Dallas DS18B20 1-Wire</span>
            </div>
          </div>

          {/* Temperature Trend Chart */}
          <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Temperature Telemetry Log ({readings.length} points)
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Safe Band: 2.0°C – 8.0°C
              </span>
            </div>
            <TemperatureChart
              readings={readings}
              deviceName={device.deviceName}
              minSafe={device.minimumTemperature}
              maxSafe={device.maximumTemperature}
              criticalLow={device.criticalLowTemperature}
              criticalHigh={device.criticalHighTemperature}
              height={260}
            />
          </div>

          {/* Real-Time Interactive Simulation Controls for this specific unit */}
          <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-600" />
              <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                Direct Unit Simulation Controls
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {/* Temperature Adjust Buttons */}
              <div className="flex items-center gap-1 col-span-2 sm:col-span-1">
                <button
                  onClick={() => onAdjustTemp(device.deviceId, -0.5)}
                  className="flex-1 py-2 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>0.5°C</span>
                </button>
                <button
                  onClick={() => onAdjustTemp(device.deviceId, 0.5)}
                  className="flex-1 py-2 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>0.5°C</span>
                </button>
              </div>

              {/* Door Toggle */}
              <button
                onClick={() => onToggleDoor(device.deviceId)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border ${
                  device.doorOpen 
                    ? 'bg-amber-600 text-white border-amber-700' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                }`}
              >
                {device.doorOpen ? <DoorOpen className="w-4 h-4" /> : <DoorClosed className="w-4 h-4" />}
                <span>{device.doorOpen ? 'Close Door' : 'Open Door'}</span>
              </button>

              {/* Power Outage Toggle */}
              <button
                onClick={() => onTogglePower(device.deviceId)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border ${
                  device.powerStatus !== 'MAINS_AC' 
                    ? 'bg-red-600 text-white border-red-700' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                }`}
              >
                {device.powerStatus !== 'MAINS_AC' ? <ZapOff className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                <span>{device.powerStatus !== 'MAINS_AC' ? 'Restore AC' : 'Cut AC Power'}</span>
              </button>

              {/* Sensor Fault Toggle */}
              <button
                onClick={() => onToggleSensor(device.deviceId)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border ${
                  device.sensorStatus === 'FAULTY' 
                    ? 'bg-purple-600 text-white border-purple-700' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{device.sensorStatus === 'FAULTY' ? 'Fix Sensor' : 'Fault Sensor'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
