/**
 * Active Excursion Alerts Banner
 * Surfaces active critical & warning excursions with 1-click nurse acknowledgment.
 */

import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle, ArrowRight, Clock } from 'lucide-react';
import { ColdChainAlert } from '../../types';

interface ActiveAlertsBannerProps {
  alerts: ColdChainAlert[];
  onAcknowledgeAlert: (alertId: string) => void;
  onNavigateToAlerts: () => void;
}

export const ActiveAlertsBanner: React.FC<ActiveAlertsBannerProps> = ({
  alerts,
  onAcknowledgeAlert,
  onNavigateToAlerts,
}) => {
  const activeAlerts = alerts.filter(a => a.status !== 'RESOLVED');

  if (activeAlerts.length === 0) {
    return (
      <div className="flex items-center justify-between p-3.5 bg-emerald-50/60 border border-emerald-200/80 rounded-xl text-emerald-800 text-xs">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">All Cold-Chain Units Operating Nominally:</span>
          <span className="text-emerald-700 hidden sm:inline">All 3 simulated vaccine fridges within WHO standard 2.0°C - 8.0°C range.</span>
        </div>
        <span className="text-[11px] font-mono text-emerald-600">Continuous Monitoring Active</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {activeAlerts.map(alert => {
        const isCritical = alert.severity === 'CRITICAL';
        return (
          <div
            key={alert.alertId}
            className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border shadow-xs gap-3 ${
              isCritical 
                ? 'bg-red-50 border-red-300 text-red-900 ring-1 ring-red-400/40' 
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-1.5 rounded-lg shrink-0 ${isCritical ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                {isCritical ? <AlertOctagon className="w-5 h-5 animate-pulse" /> : <AlertTriangle className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-bold uppercase tracking-wider ${isCritical ? 'text-red-700' : 'text-amber-700'}`}>
                    {alert.severity} EXCURSION
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-bold text-xs text-slate-900">{alert.deviceName}</span>
                  {alert.peakTemperature !== null && (
                    <span className="font-mono text-xs font-semibold bg-white/80 px-1.5 py-0.2 rounded border border-slate-200">
                      Peak: {alert.peakTemperature.toFixed(1)}°C
                    </span>
                  )}
                  {alert.acknowledged && (
                    <span className="text-[10px] bg-slate-200 text-slate-700 font-medium px-1.5 py-0.2 rounded">
                      Acknowledged by {alert.acknowledgedBy}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 mt-1 font-medium">{alert.message}</p>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1 font-mono">
                  <Clock className="w-3 h-3" />
                  <span>Started {new Date(alert.startTime).toLocaleTimeString()}</span>
                  <span>·</span>
                  <span>Duration: {alert.durationSeconds}s</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              {!alert.acknowledged ? (
                <button
                  onClick={() => onAcknowledgeAlert(alert.alertId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-colors ${
                    isCritical 
                      ? 'bg-red-600 hover:bg-red-700 text-white' 
                      : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }`}
                >
                  Acknowledge Alert
                </button>
              ) : (
                <span className="text-xs text-slate-500 font-medium italic">Pending Temp Normalization</span>
              )}
              <button
                onClick={onNavigateToAlerts}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-white/60 rounded-md transition-colors"
                title="View in Alerts Log"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
