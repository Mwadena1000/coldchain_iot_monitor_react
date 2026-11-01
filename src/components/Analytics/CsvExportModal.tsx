/**
 * RFC 4180 Compliant Cold-Chain Telemetry CSV Export Modal
 */

import React, { useState } from 'react';
import { Download, X, FileText, CheckCircle2 } from 'lucide-react';
import { Device, TemperatureReading } from '../../types';

interface CsvExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  devices: Device[];
  readingsMap: Record<string, TemperatureReading[]>;
}

export const CsvExportModal: React.FC<CsvExportModalProps> = ({
  isOpen,
  onClose,
  devices,
  readingsMap,
}) => {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('ALL');
  const [exported, setExported] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleGenerateCsv = () => {
    const headers = [
      'Timestamp_Epoch_Ms',
      'ISO_Timestamp',
      'Device_ID',
      'Device_Name',
      'Clinic_Location',
      'Temperature_Celsius',
      'Power_Status',
      'Battery_Percentage',
      'Door_State',
      'Offline_Buffered',
      'Safe_Range_Min',
      'Safe_Range_Max',
      'Is_Excursion',
    ];

    const rows: string[] = [headers.join(',')];

    const targetDevices = selectedDeviceId === 'ALL' 
      ? devices 
      : devices.filter(d => d.deviceId === selectedDeviceId);

    targetDevices.forEach(device => {
      const readings = readingsMap[device.deviceId] || [];
      readings.forEach(r => {
        const tempVal = r.temperature !== null ? r.temperature.toFixed(2) : 'FAULT';
        const isExcursion = r.temperature !== null && 
          (r.temperature < device.minimumTemperature || r.temperature > device.maximumTemperature);

        const row = [
          r.timestamp,
          `"${new Date(r.timestamp).toISOString()}"`,
          `"${device.deviceId}"`,
          `"${device.deviceName.replace(/"/g, '""')}"`,
          `"${device.location.replace(/"/g, '""')}"`,
          tempVal,
          `"${r.powerStatus}"`,
          r.batteryPercentage,
          `"${r.doorOpen ? 'OPEN' : 'CLOSED'}"`,
          `"${r.bufferedOffline ? 'TRUE' : 'FALSE'}"`,
          device.minimumTemperature,
          device.maximumTemperature,
          `"${isExcursion ? 'YES' : 'NO'}"`,
        ];
        rows.push(row.join(','));
      });
    });

    const csvContent = rows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `coldchain_telemetry_${selectedDeviceId}_${new Date().toISOString().slice(0, 10)}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExported(true);
    setTimeout(() => setExported(false), 3000);
  };

  const totalPoints = selectedDeviceId === 'ALL'
    ? Object.values(readingsMap).reduce((acc, list) => acc + list.length, 0)
    : (readingsMap[selectedDeviceId]?.length || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-slate-900 text-base">Export Temperature Telemetry</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Export WHO cold-chain temperature telemetry logs as an RFC-4180 compliant CSV file suitable for audits, epidemiological reporting, and spreadsheet analysis.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Target Device Scope
            </label>
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800"
            >
              <option value="ALL">All Active Refrigerators (Full Clinic Fleet)</option>
              {devices.map(d => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.deviceName} ({d.deviceId}) - {d.location}
                </option>
              ))}
            </select>
          </div>

          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Total data points to export:</span>
              <span className="font-mono font-bold text-slate-800">{totalPoints} records</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Format:</span>
              <span className="font-mono text-slate-800">CSV (RFC 4180, UTF-8)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Includes:</span>
              <span className="text-slate-700">Epoch ms, ISO timestamp, Temp, Door, Power, Excursion flag</span>
            </div>
          </div>

          {exported && (
            <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-medium border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>CSV file downloaded successfully!</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleGenerateCsv}
            disabled={totalPoints === 0}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download CSV ({totalPoints} rows)
          </button>
        </div>
      </div>
    </div>
  );
};
