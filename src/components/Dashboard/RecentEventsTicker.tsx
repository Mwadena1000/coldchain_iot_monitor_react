/**
 * Recent Event History Ticker for Dashboard & Audit Log
 */

import React from 'react';
import { 
  Activity, 
  DoorOpen, 
  DoorClosed, 
  ZapOff, 
  Zap, 
  WifiOff, 
  Wifi, 
  AlertTriangle, 
  CheckCircle2, 
  Bell, 
  ShieldAlert 
} from 'lucide-react';
import { SystemEvent } from '../../types';

interface RecentEventsTickerProps {
  events: SystemEvent[];
  maxItems?: number;
}

export const RecentEventsTicker: React.FC<RecentEventsTickerProps> = ({ events, maxItems = 6 }) => {
  const displayEvents = events.slice(0, maxItems);

  const getEventIcon = (type: SystemEvent['eventType']) => {
    switch (type) {
      case 'DOOR_OPENED':
        return <DoorOpen className="w-3.5 h-3.5 text-amber-500" />;
      case 'DOOR_CLOSED':
        return <DoorClosed className="w-3.5 h-3.5 text-slate-500" />;
      case 'POWER_FAILURE':
        return <ZapOff className="w-3.5 h-3.5 text-red-500" />;
      case 'POWER_RESTORED':
        return <Zap className="w-3.5 h-3.5 text-emerald-500" />;
      case 'DEVICE_DISCONNECTED':
        return <WifiOff className="w-3.5 h-3.5 text-slate-500" />;
      case 'DEVICE_RECONNECTED':
        return <Wifi className="w-3.5 h-3.5 text-emerald-500" />;
      case 'EXCURSION_DETECTED':
        return <AlertTriangle className="w-3.5 h-3.5 text-red-500" />;
      case 'EXCURSION_RESOLVED':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />;
      case 'SENSOR_FAILURE':
        return <ShieldAlert className="w-3.5 h-3.5 text-purple-500" />;
      default:
        return <Activity className="w-3.5 h-3.5 text-blue-500" />;
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-slate-500" />
          <h4 className="font-semibold text-xs text-slate-800 uppercase tracking-wider">
            Cold-Chain Event Audit Log
          </h4>
        </div>
        <span className="text-[10px] font-mono text-slate-400">Live Telemetry Feed</span>
      </div>

      <div className="divide-y divide-slate-100">
        {displayEvents.length > 0 ? (
          displayEvents.map((evt) => (
            <div key={evt.eventId} className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-2.5 min-w-0 pr-3">
                <div className="p-1 rounded-md bg-slate-100 shrink-0">
                  {getEventIcon(evt.eventType)}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 truncate">{evt.description}</p>
                  <span className="text-[10px] text-slate-400 font-mono">{evt.deviceName} ({evt.deviceId})</span>
                </div>
              </div>
              <span className="text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                {new Date(evt.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))
        ) : (
          <div className="p-6 text-center text-xs text-slate-400">
            No system events recorded yet. Simulation running.
          </div>
        )}
      </div>
    </div>
  );
};
