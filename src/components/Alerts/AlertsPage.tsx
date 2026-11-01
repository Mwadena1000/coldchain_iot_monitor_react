/**
 * Alerts Management & Cold-Chain Excursion Response Console
 * Features multi-state filtering, duration tracking, peak telemetry analysis,
 * and clinical staff acknowledgment.
 */

import React, { useState } from 'react';
import { 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2, 
  Clock, 
  Search, 
  Filter, 
  UserCheck, 
  ShieldAlert,
  ArrowUpDown
} from 'lucide-react';
import { ColdChainAlert, Device, AlertSeverity, AlertStatus } from '../../types';

interface AlertsPageProps {
  alerts: ColdChainAlert[];
  devices: Device[];
  onAcknowledgeAlert: (alertId: string) => void;
}

export const AlertsPage: React.FC<AlertsPageProps> = ({
  alerts,
  devices,
  onAcknowledgeAlert,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [deviceFilter, setDeviceFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredAlerts = alerts.filter(alert => {
    if (statusFilter !== 'ALL' && alert.status !== statusFilter) return false;
    if (severityFilter !== 'ALL' && alert.severity !== severityFilter) return false;
    if (deviceFilter !== 'ALL' && alert.deviceId !== deviceFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const match = alert.deviceName.toLowerCase().includes(q) ||
                    alert.deviceId.toLowerCase().includes(q) ||
                    alert.message.toLowerCase().includes(q) ||
                    alert.alertType.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Cold-Chain Excursion & Alert Console</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit log of WHO cold-chain temperature violations, power cuts, sensor faults, and nurse acknowledgments
          </p>
        </div>

        {/* Quick Stats Strip */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 bg-red-100 text-red-800 rounded-md font-bold">
            {alerts.filter(a => a.severity === 'CRITICAL' && a.status !== 'RESOLVED').length} Critical
          </span>
          <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-md font-bold">
            {alerts.filter(a => a.severity === 'WARNING' && a.status !== 'RESOLVED').length} Warning
          </span>
          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-md font-bold">
            {alerts.filter(a => a.status === 'RESOLVED').length} Resolved
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg">
            {['ALL', 'ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'].map(st => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  statusFilter === st ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Severity Dropdown */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical Only</option>
            <option value="WARNING">Warning Only</option>
          </select>

          {/* Device Dropdown */}
          <select
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="ALL">All Refrigerators</option>
            {devices.map(d => (
              <option key={d.deviceId} value={d.deviceId}>{d.deviceName} ({d.deviceId})</option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search alerts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 pr-3 py-1 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-44"
          />
        </div>
      </div>

      {/* Alerts Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Severity / Type</th>
                <th className="px-4 py-3">Device / Location</th>
                <th className="px-4 py-3">Trigger Temp</th>
                <th className="px-4 py-3">Peak Temp</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAlerts.length > 0 ? (
                filteredAlerts.map(alert => {
                  const isCrit = alert.severity === 'CRITICAL';
                  const isResolved = alert.status === 'RESOLVED';
                  const isAcked = alert.acknowledged;

                  return (
                    <tr key={alert.alertId} className="hover:bg-slate-50/70 transition-colors">
                      {/* Severity & Type */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {isCrit ? (
                            <AlertOctagon className="w-4 h-4 text-red-500 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                          )}
                          <div>
                            <span className={`font-bold block ${isCrit ? 'text-red-700' : 'text-amber-700'}`}>
                              {alert.severity}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {alert.alertType}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Device */}
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-900 block">{alert.deviceName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{alert.deviceId}</span>
                      </td>

                      {/* Trigger Temp */}
                      <td className="px-4 py-3 font-mono font-medium text-slate-700 tabular-nums">
                        {alert.temperatureAtTrigger !== null ? `${alert.temperatureAtTrigger.toFixed(1)}°C` : 'N/A'}
                      </td>

                      {/* Peak Temp */}
                      <td className="px-4 py-3 font-mono font-bold tabular-nums">
                        {alert.peakTemperature !== null ? (
                          <span className={isCrit ? 'text-red-600' : 'text-amber-600'}>
                            {alert.peakTemperature.toFixed(1)}°C
                          </span>
                        ) : 'N/A'}
                      </td>

                      {/* Started */}
                      <td className="px-4 py-3 text-slate-500 font-mono tabular-nums">
                        {new Date(alert.startTime).toLocaleTimeString()}
                      </td>

                      {/* Duration */}
                      <td className="px-4 py-3 text-slate-700 font-mono tabular-nums">
                        {Math.floor(alert.durationSeconds / 60)}m {alert.durationSeconds % 60}s
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        {isResolved ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Resolved
                          </span>
                        ) : isAcked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            <UserCheck className="w-3 h-3 text-blue-600" />
                            Acked ({alert.acknowledgedBy})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200 animate-pulse">
                            Active
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3 text-right">
                        {!isAcked && !isResolved ? (
                          <button
                            onClick={() => onAcknowledgeAlert(alert.alertId)}
                            className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold shadow-2xs transition-colors"
                          >
                            Acknowledge
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-mono italic">
                            {isResolved ? 'Closed' : 'Under Review'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    No cold-chain excursion alerts matching current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
