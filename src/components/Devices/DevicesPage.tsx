/**
 * Cold-Chain Refrigerator Fleet Management View
 */

import React, { useState } from 'react';
import { Server, Search, Filter, SlidersHorizontal, CheckCircle2, AlertTriangle, AlertOctagon, WifiOff } from 'lucide-react';
import { Device, ColdChainAlert } from '../../types';
import { DeviceOverviewCard } from '../Dashboard/DeviceOverviewCard';

interface DevicesPageProps {
  devices: Device[];
  alerts: ColdChainAlert[];
  onSelectDevice: (deviceId: string) => void;
  onOpenSimLabForDevice: (deviceId: string) => void;
}

export const DevicesPage: React.FC<DevicesPageProps> = ({
  devices,
  alerts,
  onSelectDevice,
  onOpenSimLabForDevice,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredDevices = devices.filter(d => {
    const matchesSearch = d.deviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          d.deviceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          d.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          d.medications.some(m => m.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'NORMAL') return d.deviceStatus === 'NORMAL';
    if (statusFilter === 'WARNING') return d.deviceStatus === 'WARNING';
    if (statusFilter === 'CRITICAL') return d.deviceStatus === 'CRITICAL' || d.deviceStatus === 'SENSOR_FAULT';
    if (statusFilter === 'OFFLINE') return d.connectivityStatus === 'OFFLINE';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">Refrigerator Fleet Management</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time status of all {devices.length} IoT monitored cold-chain storage units in rural health facilities
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter fridge or vaccine..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-44 sm:w-56"
            />
          </div>

          {/* Status Segmented Filter */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg text-xs font-medium">
            {['ALL', 'NORMAL', 'WARNING', 'CRITICAL', 'OFFLINE'].map(st => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  statusFilter === st 
                    ? 'bg-white text-slate-900 font-bold shadow-xs' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Device Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDevices.map(device => (
          <DeviceOverviewCard
            key={device.deviceId}
            device={device}
            activeAlerts={alerts}
            onSelectDevice={onSelectDevice}
            onOpenSimLabForDevice={onOpenSimLabForDevice}
          />
        ))}
      </div>

      {filteredDevices.length === 0 && (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200 text-slate-500 text-sm">
          No refrigerators found matching the filter "{searchTerm || statusFilter}".
        </div>
      )}
    </div>
  );
};
