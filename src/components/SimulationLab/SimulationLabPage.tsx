/**
 * Interactive Cold-Chain Simulation Lab & Fault Injection Workbench
 * Comprehensive controls for testing all physical and environmental failure modes:
 * - Temperature adjustments & Direct thermal injection
 * - Door convection states (door open/closed)
 * - Power grid cuts & battery inverter failover
 * - DS18B20 1-Wire sensor disconnects / CRC corruptions
 * - GSM cellular network failure & offline buffering
 * - 9 Scenario Presets with live state transitions
 */

import React, { useState } from 'react';
import { 
  FlaskConical, 
  Play, 
  Pause, 
  RotateCcw, 
  Sliders, 
  DoorClosed, 
  DoorOpen, 
  Zap, 
  ZapOff, 
  Wifi, 
  WifiOff, 
  ShieldCheck, 
  ShieldAlert, 
  Plus, 
  Minus, 
  Gauge, 
  Radio, 
  CheckCircle2, 
  AlertTriangle,
  Flame,
  Snowflake,
  Wind,
  Layers
} from 'lucide-react';
import { Device, ScenarioPresetId, SimulationSettings } from '../../types';

interface SimulationLabPageProps {
  devices: Device[];
  selectedDeviceId: string;
  onSelectDeviceId: (id: string) => void;
  isRunning: boolean;
  onTogglePlayPause: () => void;
  onResetSimulation: () => void;
  settings: SimulationSettings;
  onUpdateSettings: (newSettings: Partial<SimulationSettings>) => void;
  onAdjustTemp: (deviceId: string, delta: number) => void;
  onSetDirectTemp: (deviceId: string, temp: number) => void;
  onSetTargetTemp: (deviceId: string, target: number) => void;
  onToggleDoor: (deviceId: string) => void;
  onTogglePower: (deviceId: string) => void;
  onToggleSensor: (deviceId: string) => void;
  onToggleConnectivity: (deviceId: string) => void;
  onApplyScenarioPreset: (preset: ScenarioPresetId, deviceId?: string) => void;
}

export const SimulationLabPage: React.FC<SimulationLabPageProps> = ({
  devices,
  selectedDeviceId,
  onSelectDeviceId,
  isRunning,
  onTogglePlayPause,
  onResetSimulation,
  settings,
  onUpdateSettings,
  onAdjustTemp,
  onSetDirectTemp,
  onSetTargetTemp,
  onToggleDoor,
  onTogglePower,
  onToggleSensor,
  onToggleConnectivity,
  onApplyScenarioPreset,
}) => {
  const currentDevice = devices.find(d => d.deviceId === selectedDeviceId) || devices[0];
  const [sliderTemp, setSliderTemp] = useState<number>(currentDevice.currentTemperature ?? 4.5);

  const scenarioPresets: {
    id: ScenarioPresetId;
    title: string;
    description: string;
    badge: string;
    badgeColor: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'NORMAL_OPERATION',
      title: '1. Normal Operation',
      description: 'Stabilizes fridge around 4.5°C, restores mains AC, closes door, online GSM.',
      badge: 'NOMINAL',
      badgeColor: 'bg-emerald-100 text-emerald-800',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'GRADUAL_INCREASE',
      title: '2. Gradual Temp Rise',
      description: 'Compressor idles, ambient room heat slowly warms internal chamber +2.5°C.',
      badge: 'DRIFT',
      badgeColor: 'bg-amber-100 text-amber-800',
      icon: <Flame className="w-4 h-4 text-amber-600" />,
    },
    {
      id: 'GRADUAL_DECREASE',
      title: '3. Gradual Temp Drop',
      description: 'Thermostat runs compressor continuously, lowering temperature toward 1.5°C.',
      badge: 'COOLING',
      badgeColor: 'bg-blue-100 text-blue-800',
      icon: <Snowflake className="w-4 h-4 text-blue-600" />,
    },
    {
      id: 'DOOR_LEFT_OPEN',
      title: '4. Refrigerator Door Left Open',
      description: 'Convective heat transfer from 28°C ambient room air drives rapid warming.',
      badge: 'CONVECTION',
      badgeColor: 'bg-amber-100 text-amber-800',
      icon: <DoorOpen className="w-4 h-4 text-amber-600" />,
    },
    {
      id: 'POWER_FAILURE',
      title: '5. Clinic Power Outage',
      description: 'Mains AC grid disconnected. Compressor cuts out. Battery backup active.',
      badge: 'GRID CUT',
      badgeColor: 'bg-red-100 text-red-800',
      icon: <ZapOff className="w-4 h-4 text-red-600" />,
    },
    {
      id: 'CONNECTIVITY_FAILURE',
      title: '6. Cellular Link Down',
      description: 'GSM network tower blackout. Local sensor buffers readings to internal Flash.',
      badge: 'OFFLINE',
      badgeColor: 'bg-slate-200 text-slate-800',
      icon: <WifiOff className="w-4 h-4 text-slate-600" />,
    },
    {
      id: 'SENSOR_FAILURE',
      title: '7. DS18B20 Sensor Fault',
      description: 'Simulates 1-Wire wire cut or CRC corruption. Temperature reading invalid.',
      badge: 'HARDWARE FAULT',
      badgeColor: 'bg-purple-100 text-purple-800',
      icon: <ShieldAlert className="w-4 h-4 text-purple-600" />,
    },
    {
      id: 'CRITICAL_EXCURSION',
      title: '8. Critical High Excursion',
      description: 'Severe thermal excursion (> 10°C) triggering emergency alerts and audio alarm.',
      badge: 'CRITICAL',
      badgeColor: 'bg-red-100 text-red-800',
      icon: <Flame className="w-4 h-4 text-red-600" />,
    },
    {
      id: 'EXCURSION_RECOVERY',
      title: '9. Thermal Recovery',
      description: 'Restores power, closes door, and recovers chamber temperature to 4.8°C.',
      badge: 'RECOVERY',
      badgeColor: 'bg-emerald-100 text-emerald-800',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Interactive Simulation Lab</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Test and stress-test the cold-chain telemetry pipeline with physical failure scenarios and thermal injection
          </p>
        </div>

        {/* Global Simulation Master Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onTogglePlayPause}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs ${
              isRunning ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isRunning ? 'Pause Engine' : 'Resume Engine'}</span>
          </button>

          <button
            onClick={onResetSimulation}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Factory</span>
          </button>
        </div>
      </div>

      {/* Target Device Selector & Active Status Pill */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Target Refrigerator:
          </span>
          <div className="flex gap-1.5 flex-wrap">
            {devices.map(d => (
              <button
                key={d.deviceId}
                onClick={() => {
                  onSelectDeviceId(d.deviceId);
                  setSliderTemp(d.currentTemperature ?? 4.5);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  d.deviceId === selectedDeviceId
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {d.deviceName} ({d.deviceId})
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-slate-500">Current Temp:</span>
          <span className="text-base font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded">
            {currentDevice.currentTemperature !== null ? `${currentDevice.currentTemperature.toFixed(2)}°C` : 'SENSOR FAULT'}
          </span>
          <span className="text-slate-500">Status:</span>
          <span className={`px-2 py-0.5 rounded font-bold ${
            currentDevice.deviceStatus === 'NORMAL' ? 'bg-emerald-100 text-emerald-800' :
            currentDevice.deviceStatus === 'WARNING' ? 'bg-amber-100 text-amber-800' :
            currentDevice.deviceStatus === 'CRITICAL' ? 'bg-red-100 text-red-800' :
            'bg-slate-200 text-slate-700'
          }`}>
            {currentDevice.deviceStatus}
          </span>
        </div>
      </div>

      {/* Control Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Panel 1: Temperature & Thermal Dynamics Controls */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Gauge className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Temperature Controls
            </h3>
          </div>

          {/* Quick Increment Buttons */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 block mb-2">Step Increments</label>
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => onAdjustTemp(selectedDeviceId, -2.0)}
                className="py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-mono font-bold transition-colors"
              >
                -2.0°C
              </button>
              <button
                onClick={() => onAdjustTemp(selectedDeviceId, -0.5)}
                className="py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-mono font-bold transition-colors"
              >
                -0.5°C
              </button>
              <button
                onClick={() => onAdjustTemp(selectedDeviceId, 0.5)}
                className="py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-mono font-bold transition-colors"
              >
                +0.5°C
              </button>
              <button
                onClick={() => onAdjustTemp(selectedDeviceId, 2.0)}
                className="py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-mono font-bold transition-colors"
              >
                +2.0°C
              </button>
            </div>
          </div>

          {/* Direct Slider Injection */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-700">Direct Thermal Injection:</span>
              <span className="font-mono font-bold text-blue-600">{sliderTemp.toFixed(1)}°C</span>
            </div>
            <input
              type="range"
              min="-5"
              max="20"
              step="0.1"
              value={sliderTemp}
              onChange={(e) => setSliderTemp(parseFloat(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>-5°C (Deep Freeze)</span>
              <span className="text-emerald-600 font-semibold">2°C - 8°C (Safe)</span>
              <span>20°C (Ambient Warm)</span>
            </div>
            <button
              onClick={() => onSetDirectTemp(selectedDeviceId, sliderTemp)}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              Inject {sliderTemp.toFixed(1)}°C to {currentDevice.deviceId}
            </button>
          </div>

          {/* Target Setpoint */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-600">Thermostat Target:</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => onSetTargetTemp(selectedDeviceId, 4.0)}
                className={`px-2 py-1 rounded text-xs font-mono ${currentDevice.targetTemperature === 4.0 ? 'bg-blue-600 text-white' : 'bg-slate-100'}`}
              >
                4.0°C
              </button>
              <button
                onClick={() => onSetTargetTemp(selectedDeviceId, 4.5)}
                className={`px-2 py-1 rounded text-xs font-mono ${currentDevice.targetTemperature === 4.5 ? 'bg-blue-600 text-white' : 'bg-slate-100'}`}
              >
                4.5°C
              </button>
              <button
                onClick={() => onSetTargetTemp(selectedDeviceId, 5.0)}
                className={`px-2 py-1 rounded text-xs font-mono ${currentDevice.targetTemperature === 5.0 ? 'bg-blue-600 text-white' : 'bg-slate-100'}`}
              >
                5.0°C
              </button>
            </div>
          </div>
        </div>

        {/* Panel 2: Hardware & Environmental Fault Toggles */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Layers className="w-4 h-4 text-amber-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Hardware & Environmental Toggles
            </h3>
          </div>

          <div className="space-y-3">
            {/* Door Open / Close Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2.5">
                {currentDevice.doorOpen ? (
                  <DoorOpen className="w-5 h-5 text-amber-600" />
                ) : (
                  <DoorClosed className="w-5 h-5 text-slate-500" />
                )}
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Refrigerator Door</span>
                  <span className="text-[11px] text-slate-500">
                    {currentDevice.doorOpen ? 'Open (Warm air rushing in)' : 'Closed (Insulated)'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => onToggleDoor(selectedDeviceId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  currentDevice.doorOpen ? 'bg-amber-600 text-white' : 'bg-white border border-slate-300 text-slate-800'
                }`}
              >
                {currentDevice.doorOpen ? 'Close Door' : 'Open Door'}
              </button>
            </div>

            {/* Mains Power Failure Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2.5">
                {currentDevice.powerStatus === 'MAINS_AC' ? (
                  <Zap className="w-5 h-5 text-blue-600" />
                ) : (
                  <ZapOff className="w-5 h-5 text-red-500" />
                )}
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Mains Grid Power</span>
                  <span className="text-[11px] text-slate-500">
                    {currentDevice.powerStatus === 'MAINS_AC' ? 'Mains 230V Active' : 'Blackout! Battery Active'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => onTogglePower(selectedDeviceId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  currentDevice.powerStatus !== 'MAINS_AC' ? 'bg-red-600 text-white' : 'bg-white border border-slate-300 text-slate-800'
                }`}
              >
                {currentDevice.powerStatus !== 'MAINS_AC' ? 'Restore AC' : 'Cut Power'}
              </button>
            </div>

            {/* DS18B20 Sensor Fault Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2.5">
                {currentDevice.sensorStatus === 'OPERATIONAL' ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-purple-600" />
                )}
                <div>
                  <span className="text-xs font-bold text-slate-900 block">DS18B20 Sensor</span>
                  <span className="text-[11px] text-slate-500">
                    {currentDevice.sensorStatus === 'OPERATIONAL' ? '1-Wire Bus Valid' : 'CRC Error / Wire Cut'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => onToggleSensor(selectedDeviceId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  currentDevice.sensorStatus === 'FAULTY' ? 'bg-purple-600 text-white' : 'bg-white border border-slate-300 text-slate-800'
                }`}
              >
                {currentDevice.sensorStatus === 'FAULTY' ? 'Fix Sensor' : 'Fault Sensor'}
              </button>
            </div>

            {/* Cellular Connectivity Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2.5">
                {currentDevice.connectivityStatus === 'ONLINE' ? (
                  <Wifi className="w-5 h-5 text-emerald-600" />
                ) : (
                  <WifiOff className="w-5 h-5 text-slate-500" />
                )}
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Cellular Network</span>
                  <span className="text-[11px] text-slate-500">
                    {currentDevice.connectivityStatus === 'ONLINE' ? 'GSM GPRS Online' : 'Network Disconnected'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => onToggleConnectivity(selectedDeviceId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  currentDevice.connectivityStatus === 'OFFLINE' ? 'bg-slate-800 text-white' : 'bg-white border border-slate-300 text-slate-800'
                }`}
              >
                {currentDevice.connectivityStatus === 'OFFLINE' ? 'Reconnect' : 'Disconnect'}
              </button>
            </div>
          </div>
        </div>

        {/* Panel 3: Engine Tuning & Timing */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Wind className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Simulation Rate & Environment
            </h3>
          </div>

          {/* Sampling Interval */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-700">IoT Sampling Interval:</span>
              <span className="font-mono font-bold text-blue-600">{settings.samplingIntervalSeconds}s</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-xs font-mono">
              {[2, 3, 5, 10].map(sec => (
                <button
                  key={sec}
                  onClick={() => onUpdateSettings({ samplingIntervalSeconds: sec })}
                  className={`py-1.5 rounded-md font-bold transition-colors ${
                    settings.samplingIntervalSeconds === sec
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400">Default simulated sampling period is 5 seconds.</p>
          </div>

          {/* Simulation Speed Multiplier */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-700">Clock Multiplier:</span>
              <span className="font-mono font-bold text-blue-600">{settings.simulationSpeedMultiplier}x Speed</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-xs font-mono">
              {[1, 2, 5, 10].map(mult => (
                <button
                  key={mult}
                  onClick={() => onUpdateSettings({ simulationSpeedMultiplier: mult })}
                  className={`py-1.5 rounded-md font-bold transition-colors ${
                    settings.simulationSpeedMultiplier === mult
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {mult}x
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400">Accelerates thermal drift and event time-compression.</p>
          </div>

          {/* Ambient Room Temperature */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-700">Rural Clinic Ambient:</span>
              <span className="font-mono font-bold text-amber-600">{settings.ambientTemperature}°C</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
              {[22, 28, 35].map(amb => (
                <button
                  key={amb}
                  onClick={() => onUpdateSettings({ ambientTemperature: amb })}
                  className={`py-1.5 rounded-md font-bold transition-colors ${
                    settings.ambientTemperature === amb
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {amb}°C
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400">Simulates tropical heat load on insulation.</p>
          </div>
        </div>
      </div>

      {/* 9 Automated Scenario Presets Section */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Automated Test Scenarios (9 Presets)
              </h3>
              <p className="text-xs text-slate-500">
                Click any scenario below to trigger actual physical state transitions in the simulation engine
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-400 font-mono">
            Affects: {currentDevice.deviceName}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {scenarioPresets.map(preset => (
            <button
              key={preset.id}
              onClick={() => onApplyScenarioPreset(preset.id, selectedDeviceId)}
              className="p-3.5 text-left rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2 font-bold text-xs text-slate-900 group-hover:text-blue-700 transition-colors">
                    {preset.icon}
                    <span>{preset.title}</span>
                  </div>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${preset.badgeColor}`}>
                    {preset.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {preset.description}
                </p>
              </div>
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex justify-end">
                <span className="text-[10px] font-bold text-blue-600 group-hover:underline">
                  Execute Scenario →
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
