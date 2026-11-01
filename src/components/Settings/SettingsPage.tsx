/**
 * Settings & Threshold Configuration Page
 * With input validation, constraints verification, and persistence.
 */

import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  RotateCcw, 
  Save, 
  AlertCircle, 
  CheckCircle2, 
  Volume2, 
  VolumeX, 
  ShieldCheck,
  Bell
} from 'lucide-react';
import { SimulationSettings } from '../../types';
import { DEFAULT_SETTINGS } from '../../services/storageService';

interface SettingsPageProps {
  settings: SimulationSettings;
  onSaveSettings: (settings: Partial<SimulationSettings>) => void;
  onResetDefaults: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onSaveSettings,
  onResetDefaults,
}) => {
  const [form, setForm] = useState<SimulationSettings>({ ...settings });
  const [errors, setErrors] = useState<string[]>([]);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const validate = (): boolean => {
    const errs: string[] = [];

    if (form.defaultMinTemp >= form.defaultMaxTemp) {
      errs.push('Minimum acceptable temperature must be strictly less than maximum temperature.');
    }

    if (form.defaultCriticalLow >= form.defaultMinTemp) {
      errs.push('Critical low threshold must be below the minimum acceptable temperature.');
    }

    if (form.defaultCriticalHigh <= form.defaultMaxTemp) {
      errs.push('Critical high threshold must be above the maximum acceptable temperature.');
    }

    if (form.samplingIntervalSeconds < 1 || form.samplingIntervalSeconds > 60) {
      errs.push('Sampling interval must be between 1 and 60 seconds.');
    }

    if (form.ambientTemperature < 10 || form.ambientTemperature > 50) {
      errs.push('Ambient temperature must be between 10°C and 50°C.');
    }

    setErrors(errs);
    return errs.length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSaveSettings(form);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  };

  const handleReset = () => {
    setForm({ ...DEFAULT_SETTINGS });
    setErrors([]);
    onResetDefaults();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">System Configuration & Thresholds</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure WHO EPI temperature bounds, telemetry sampling intervals, and acoustic alert settings
          </p>
        </div>

        <button
          onClick={handleReset}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition-colors self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset WHO Defaults</span>
        </button>
      </div>

      {/* Validation Errors Box */}
      {errors.length > 0 && (
        <div className="p-4 bg-red-50 border border-red-300 rounded-xl text-xs text-red-800 space-y-1">
          <div className="flex items-center gap-2 font-bold text-red-900">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <span>Invalid Configuration Parameters:</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {errors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {saveSuccess && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold border border-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Configuration saved and active across all refrigerators!</span>
        </div>
      )}

      {/* Settings Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Temperature Thresholds */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              WHO EPI Cold-Chain Thresholds
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minimum Safe Temperature (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={form.defaultMinTemp}
                onChange={(e) => setForm({ ...form, defaultMinTemp: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Default: 2.0°C (Vaccine freeze boundary)</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Maximum Safe Temperature (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={form.defaultMaxTemp}
                onChange={(e) => setForm({ ...form, defaultMaxTemp: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Default: 8.0°C (Standard upper bound)</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Critical Low Threshold (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={form.defaultCriticalLow}
                onChange={(e) => setForm({ ...form, defaultCriticalLow: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Default: -1.0°C (Immediate ice formation risk)</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Critical High Threshold (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={form.defaultCriticalHigh}
                onChange={(e) => setForm({ ...form, defaultCriticalHigh: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Default: 10.0°C (Accelerated potency loss)</span>
            </div>
          </div>
        </div>

        {/* Section 2: IoT Telemetry & Sampling Interval */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Bell className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Telemetry & Notification Preferences
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sampling Interval (Seconds)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={form.samplingIntervalSeconds}
                onChange={(e) => setForm({ ...form, samplingIntervalSeconds: parseInt(e.target.value) || 5 })}
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Simulated telemetry sample generation rate</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Simulated GSM Dispatch Delay (ms)
              </label>
              <input
                type="number"
                step="100"
                value={form.simulatedNotificationDelayMs}
                onChange={(e) => setForm({ ...form, simulatedNotificationDelayMs: parseInt(e.target.value) || 1500 })}
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Cellular network transmission latency</span>
            </div>
          </div>

          {/* Sound Alerts Switch */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {form.soundAlertsEnabled ? <Volume2 className="w-4 h-4 text-blue-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              <div>
                <span className="text-xs font-bold text-slate-900 block">Acoustic Audio Alarms</span>
                <span className="text-[11px] text-slate-500">Play synthesized warning chimes and critical buzzers</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setForm({ ...form, soundAlertsEnabled: !form.soundAlertsEnabled })}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                form.soundAlertsEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-white shadow-xs" />
            </button>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};
