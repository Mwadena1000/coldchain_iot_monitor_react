/**
 * Cold-Chain Telemetry Analytics & Audit Page
 * Calculates statistical metrics, WHO safe-zone compliance percentage,
 * and renders interactive SVG thermal charts with CSV export.
 */

import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  Download, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  BarChart2, 
  Filter 
} from 'lucide-react';
import { Device, TemperatureReading, ColdChainAlert } from '../../types';
import { TemperatureChart } from './TemperatureChart';
import { CsvExportModal } from './CsvExportModal';

interface AnalyticsPageProps {
  devices: Device[];
  readingsMap: Record<string, TemperatureReading[]>;
  alerts: ColdChainAlert[];
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  devices,
  readingsMap,
  alerts,
}) => {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(devices[0]?.deviceId || 'FRIDGE-001');
  const [timeFilter, setTimeFilter] = useState<'15m' | '1h' | 'all'>('1h');
  const [isCsvModalOpen, setIsCsvModalOpen] = useState<boolean>(false);

  const selectedDevice = devices.find(d => d.deviceId === selectedDeviceId) || devices[0];
  const allReadings = readingsMap[selectedDeviceId] || [];

  // Filter readings by selected time frame
  const filteredReadings = useMemo(() => {
    if (allReadings.length === 0) return [];
    const now = Date.now();
    let cutoff = 0;
    if (timeFilter === '15m') cutoff = now - 15 * 60 * 1000;
    else if (timeFilter === '1h') cutoff = now - 60 * 60 * 1000;
    
    return allReadings.filter(r => r.timestamp >= cutoff);
  }, [allReadings, timeFilter]);

  // Compute live statistical metrics (DO NOT HARDCODE)
  const stats = useMemo(() => {
    const valid = filteredReadings.filter(r => r.temperature !== null && !isNaN(r.temperature));
    if (valid.length === 0) {
      return {
        min: 'N/A',
        max: 'N/A',
        avg: 'N/A',
        timeInSafePct: '100.0',
        excursionCount: 0,
        totalExcursionDurationSec: 0,
      };
    }

    const temps = valid.map(r => r.temperature as number);
    const minVal = Math.min(...temps);
    const maxVal = Math.max(...temps);
    const avgVal = temps.reduce((a, b) => a + b, 0) / temps.length;

    const safePoints = valid.filter(r => 
      (r.temperature as number) >= (selectedDevice?.minimumTemperature ?? 2.0) &&
      (r.temperature as number) <= (selectedDevice?.maximumTemperature ?? 8.0)
    ).length;

    const safePct = ((safePoints / valid.length) * 100).toFixed(1);

    // Count excursions for this device in this time window
    const deviceAlerts = alerts.filter(a => a.deviceId === selectedDeviceId);
    const totalExcursionDuration = deviceAlerts.reduce((acc, a) => acc + a.durationSeconds, 0);

    return {
      min: `${minVal.toFixed(2)}°C`,
      max: `${maxVal.toFixed(2)}°C`,
      avg: `${avgVal.toFixed(2)}°C`,
      timeInSafePct: safePct,
      excursionCount: deviceAlerts.length,
      totalExcursionDurationSec: totalExcursionDuration,
    };
  }, [filteredReadings, selectedDevice, alerts, selectedDeviceId]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Cold-Chain Thermal Analytics</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Statistical analysis of storage temperatures, WHO compliance stability, and excursion metrics
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Device Selector */}
          <select
            value={selectedDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg shadow-2xs text-slate-800"
          >
            {devices.map(d => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.deviceName} ({d.deviceId})
              </option>
            ))}
          </select>

          {/* Time Window Tabs */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-medium">
            <button
              onClick={() => setTimeFilter('15m')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                timeFilter === '15m' ? 'bg-white font-bold text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Last 15m
            </button>
            <button
              onClick={() => setTimeFilter('1h')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                timeFilter === '1h' ? 'bg-white font-bold text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Last 1h
            </button>
            <button
              onClick={() => setTimeFilter('all')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                timeFilter === 'all' ? 'bg-white font-bold text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              All Time
            </button>
          </div>

          {/* CSV Export Button */}
          <button
            onClick={() => setIsCsvModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Dynamic Statistical KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Min Recorded</span>
          <span className="text-xl font-bold font-mono text-blue-600 block mt-1 tabular-nums">{stats.min}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Lowest valley</span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Max Recorded</span>
          <span className="text-xl font-bold font-mono text-red-600 block mt-1 tabular-nums">{stats.max}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Peak temperature</span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Average Temp</span>
          <span className="text-xl font-bold font-mono text-slate-900 block mt-1 tabular-nums">{stats.avg}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Mean core reading</span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">WHO Compliance</span>
          <span className="text-xl font-bold font-mono text-emerald-600 block mt-1 tabular-nums">{stats.timeInSafePct}%</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Time in 2.0°C-8.0°C</span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Excursions</span>
          <span className="text-xl font-bold font-mono text-amber-600 block mt-1 tabular-nums">{stats.excursionCount}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Threshold breaches</span>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Total Excursion</span>
          <span className="text-xl font-bold font-mono text-slate-800 block mt-1 tabular-nums">
            {Math.round(stats.totalExcursionDurationSec / 60)}m
          </span>
          <span className="text-[10px] text-slate-400 block mt-0.5">{stats.totalExcursionDurationSec}s elapsed</span>
        </div>
      </div>

      {/* Main Temperature Line Chart */}
      <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900">{selectedDevice.deviceName} ({selectedDevice.deviceId})</h3>
            <p className="text-xs text-slate-500">{selectedDevice.location} · {filteredReadings.length} telemetry points plotted</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
              <span>Core Temp</span>
            </span>
            <span className="flex items-center gap-1.5 text-emerald-700">
              <span className="w-3 h-2 rounded bg-emerald-100 border border-emerald-400 inline-block" />
              <span>WHO Safe Zone</span>
            </span>
          </div>
        </div>

        <TemperatureChart
          readings={filteredReadings}
          deviceName={selectedDevice.deviceName}
          minSafe={selectedDevice.minimumTemperature}
          maxSafe={selectedDevice.maximumTemperature}
          criticalLow={selectedDevice.criticalLowTemperature}
          criticalHigh={selectedDevice.criticalHighTemperature}
          height={340}
        />
      </div>

      {/* CSV Export Modal */}
      <CsvExportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        devices={devices}
        readingsMap={readingsMap}
      />
    </div>
  );
};
