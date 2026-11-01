/**
 * Smart Medication Cold-Chain Monitor for Rural Clinics
 * IoT Thermal Simulation & Management Dashboard
 */

import React, { useState, useEffect } from 'react';
import { 
  Navbar, 
  ActiveTab 
} from './components/Navbar';
import { SummaryCards } from './components/Dashboard/SummaryCards';
import { DeviceOverviewCard } from './components/Dashboard/DeviceOverviewCard';
import { ActiveAlertsBanner } from './components/Dashboard/ActiveAlertsBanner';
import { RecentEventsTicker } from './components/Dashboard/RecentEventsTicker';
import { DevicesPage } from './components/Devices/DevicesPage';
import { DeviceDetailModal } from './components/Devices/DeviceDetailModal';
import { AlertsPage } from './components/Alerts/AlertsPage';
import { AnalyticsPage } from './components/Analytics/AnalyticsPage';
import { SimulationLabPage } from './components/SimulationLab/SimulationLabPage';
import { SettingsPage } from './components/Settings/SettingsPage';
import { Esp32BridgeModal } from './components/HardwareBridge/Esp32BridgeModal';
import { TestRunnerModal } from './components/TestRunner/TestRunnerModal';

import { 
  Device, 
  TemperatureReading, 
  ColdChainAlert, 
  SystemNotification, 
  SystemEvent, 
  SimulationSettings,
  ScenarioPresetId 
} from './types';
import { simulationEngine } from './simulation/simulationEngine';
import { 
  Cpu, 
  ShieldCheck, 
  RotateCcw, 
  ExternalLink,
  Layers
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [devices, setDevices] = useState<Device[]>([]);
  const [readingsMap, setReadingsMap] = useState<Record<string, TemperatureReading[]>>({});
  const [alerts, setAlerts] = useState<ColdChainAlert[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [events, setEvents] = useState<SystemEvent[]>([]);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [settings, setSettings] = useState<SimulationSettings>(simulationEngine.getSettings());

  // Modal States
  const [selectedDeviceForModal, setSelectedDeviceForModal] = useState<Device | null>(null);
  const [simLabSelectedDeviceId, setSimLabSelectedDeviceId] = useState<string>('FRIDGE-001');
  const [isHardwareBridgeOpen, setIsHardwareBridgeOpen] = useState<boolean>(false);
  const [isTestRunnerOpen, setIsTestRunnerOpen] = useState<boolean>(false);

  // Initialize and subscribe to simulation engine
  useEffect(() => {
    const unsubscribe = simulationEngine.subscribe({
      onTick: (
        newDevices: Device[], 
        newReadings: Record<string, TemperatureReading[]>, 
        newAlerts: ColdChainAlert[], 
        newNotifs: SystemNotification[], 
        newEvents: SystemEvent[]
      ) => {
        setDevices(newDevices);
        setReadingsMap(newReadings);
        setAlerts(newAlerts);
        setNotifications(newNotifs);
        setEvents(newEvents);
        setIsRunning(simulationEngine.getIsRunning());
        setSettings(simulationEngine.getSettings());

        // Keep modal device synced if open
        setSelectedDeviceForModal(prev => {
          if (!prev) return null;
          return newDevices.find(d => d.deviceId === prev.deviceId) || null;
        });
      }
    });

    simulationEngine.start();

    return () => {
      unsubscribe();
      simulationEngine.pause();
    };
  }, []);

  // Handlers
  const handleTogglePlayPause = () => {
    const running = simulationEngine.togglePlayPause();
    setIsRunning(running);
  };

  const handleToggleSound = () => {
    const newSoundState = !settings.soundAlertsEnabled;
    simulationEngine.updateSettings({ soundAlertsEnabled: newSoundState });
  };

  const handleChangeSpeed = (multiplier: number) => {
    simulationEngine.updateSettings({ simulationSpeedMultiplier: multiplier });
  };

  const handleSelectDevice = (deviceId: string) => {
    const target = devices.find(d => d.deviceId === deviceId);
    if (target) {
      setSelectedDeviceForModal(target);
    }
  };

  const handleOpenSimLabForDevice = (deviceId: string) => {
    setSimLabSelectedDeviceId(deviceId);
    setActiveTab('simulation_lab');
  };

  const handleAdjustTemp = (deviceId: string, delta: number) => {
    simulationEngine.adjustDeviceTemperature(deviceId, delta);
  };

  const handleSetDirectTemp = (deviceId: string, temp: number) => {
    simulationEngine.setDeviceTemperature(deviceId, temp);
  };

  const handleSetTargetTemp = (deviceId: string, target: number) => {
    simulationEngine.setTargetTemperature(deviceId, target);
  };

  const handleToggleDoor = (deviceId: string) => {
    simulationEngine.toggleDoor(deviceId);
  };

  const handleTogglePower = (deviceId: string) => {
    simulationEngine.togglePower(deviceId);
  };

  const handleToggleSensor = (deviceId: string) => {
    simulationEngine.toggleSensor(deviceId);
  };

  const handleToggleConnectivity = (deviceId: string) => {
    simulationEngine.toggleConnectivity(deviceId);
  };

  const handleApplyScenarioPreset = (preset: ScenarioPresetId, deviceId?: string) => {
    simulationEngine.applyScenarioPreset(preset, deviceId);
  };

  const handleAcknowledgeAlert = (alertId: string) => {
    simulationEngine.acknowledgeAlert(alertId, 'Clinic Duty Nurse');
  };

  const handleSaveSettings = (newSettings: Partial<SimulationSettings>) => {
    simulationEngine.updateSettings(newSettings);
  };

  const handleResetDefaults = () => {
    simulationEngine.resetSimulation();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Primary Slate Navy Navbar */}
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isRunning={isRunning}
        onTogglePlayPause={handleTogglePlayPause}
        settings={settings}
        onToggleSound={handleToggleSound}
        onChangeSpeed={handleChangeSpeed}
        activeAlerts={alerts}
        onOpenHardwareBridge={() => setIsHardwareBridgeOpen(true)}
        onOpenTestRunner={() => setIsTestRunnerOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Dynamic Summary Cards */}
            <SummaryCards devices={devices} alerts={alerts} />

            {/* Active Alerts Banner */}
            <ActiveAlertsBanner
              alerts={alerts}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onNavigateToAlerts={() => setActiveTab('alerts')}
            />

            {/* Device Fleet Overview Cards */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm text-slate-900 tracking-tight">
                  Simulated Vaccine Refrigeration Fleet
                </h3>
                <span className="text-xs text-slate-500 font-mono">
                  {devices.length} Monitored Units · WHO standard [2.0°C - 8.0°C]
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {devices.map(device => (
                  <DeviceOverviewCard
                    key={device.deviceId}
                    device={device}
                    activeAlerts={alerts}
                    onSelectDevice={handleSelectDevice}
                    onOpenSimLabForDevice={handleOpenSimLabForDevice}
                  />
                ))}
              </div>
            </div>

            {/* Bottom Row: Recent Audit Events & Quick Launch Blueprint */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <RecentEventsTicker events={events} maxItems={6} />
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider mb-2">
                    <Cpu className="w-4 h-4 text-blue-600" />
                    <span>ESP32 Physical IoT Architecture</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Designed for plug-and-play transition to physical hardware. Features dual-core FreeRTOS, DS18B20 1-Wire probe, SIM800L cellular failover, and SPIFFS flash buffer.
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setIsHardwareBridgeOpen(true)}
                    className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 shadow-2xs transition-colors"
                  >
                    <span>View ESP32 Firmware & Pinout</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setIsTestRunnerOpen(true)}
                    className="w-full py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Run 12 Unit Verification Tests</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DEVICES */}
        {activeTab === 'devices' && (
          <DevicesPage
            devices={devices}
            alerts={alerts}
            onSelectDevice={handleSelectDevice}
            onOpenSimLabForDevice={handleOpenSimLabForDevice}
          />
        )}

        {/* TAB 3: ALERTS */}
        {activeTab === 'alerts' && (
          <AlertsPage
            alerts={alerts}
            devices={devices}
            onAcknowledgeAlert={handleAcknowledgeAlert}
          />
        )}

        {/* TAB 4: ANALYTICS */}
        {activeTab === 'analytics' && (
          <AnalyticsPage
            devices={devices}
            readingsMap={readingsMap}
            alerts={alerts}
          />
        )}

        {/* TAB 5: SIMULATION LAB */}
        {activeTab === 'simulation_lab' && (
          <SimulationLabPage
            devices={devices}
            selectedDeviceId={simLabSelectedDeviceId}
            onSelectDeviceId={setSimLabSelectedDeviceId}
            isRunning={isRunning}
            onTogglePlayPause={handleTogglePlayPause}
            onResetSimulation={handleResetDefaults}
            settings={settings}
            onUpdateSettings={handleSaveSettings}
            onAdjustTemp={handleAdjustTemp}
            onSetDirectTemp={handleSetDirectTemp}
            onSetTargetTemp={handleSetTargetTemp}
            onToggleDoor={handleToggleDoor}
            onTogglePower={handleTogglePower}
            onToggleSensor={handleToggleSensor}
            onToggleConnectivity={handleToggleConnectivity}
            onApplyScenarioPreset={handleApplyScenarioPreset}
          />
        )}

        {/* TAB 6: SETTINGS */}
        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">ColdChain IoT Monitor</span>
            <span>·</span>
            <span>WHO PQS / EPI Cold-Chain Specification</span>
            <span>·</span>
            <span className="font-mono text-emerald-600">ESP32 Ready</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsTestRunnerOpen(true)}
              className="text-slate-600 hover:text-slate-900 underline font-medium"
            >
              12 Unit Tests
            </button>
            <span>·</span>
            <button
              onClick={() => setIsHardwareBridgeOpen(true)}
              className="text-slate-600 hover:text-slate-900 underline font-medium"
            >
              C++ Firmware Blueprint
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <DeviceDetailModal
        device={selectedDeviceForModal}
        readings={selectedDeviceForModal ? (readingsMap[selectedDeviceForModal.deviceId] || []) : []}
        alerts={alerts}
        onClose={() => setSelectedDeviceForModal(null)}
        onAdjustTemp={handleAdjustTemp}
        onToggleDoor={handleToggleDoor}
        onTogglePower={handleTogglePower}
        onToggleSensor={handleToggleSensor}
        onToggleConnectivity={handleToggleConnectivity}
        onAcknowledgeAlert={handleAcknowledgeAlert}
      />

      <Esp32BridgeModal
        isOpen={isHardwareBridgeOpen}
        onClose={() => setIsHardwareBridgeOpen(false)}
        devices={devices}
      />

      <TestRunnerModal
        isOpen={isTestRunnerOpen}
        onClose={() => setIsTestRunnerOpen(false)}
      />
    </div>
  );
}
