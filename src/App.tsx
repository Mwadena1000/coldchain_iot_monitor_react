/**
 * Smart Medication Cold-Chain Monitor for Rural Clinics
 * IoT Thermal Simulation & Management Dashboard
 */

import React, { useState, useEffect } from 'react';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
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
import { Cpu, ShieldCheck, ArrowRight } from 'lucide-react';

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
  const [isMobileNavOpen, setIsMobileNavOpen] = useState<boolean>(false);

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
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeAlerts={alerts}
        isRunning={isRunning}
        onOpenHardwareBridge={() => setIsHardwareBridgeOpen(true)}
        onOpenTestRunner={() => setIsTestRunnerOpen(true)}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <TopBar
          activeTab={activeTab}
          isRunning={isRunning}
          onTogglePlayPause={handleTogglePlayPause}
          settings={settings}
          onToggleSound={handleToggleSound}
          onChangeSpeed={handleChangeSpeed}
          onOpenMobileMenu={() => setIsMobileNavOpen(true)}
        />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <SummaryCards devices={devices} alerts={alerts} />

            <ActiveAlertsBanner
              alerts={alerts}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onNavigateToAlerts={() => setActiveTab('alerts')}
            />

            <section>
              <div className="flex items-end justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Refrigeration units</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {devices.length} monitored · safe range 2.0°C – 8.0°C
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('devices')}
                  className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  View all
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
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
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <RecentEventsTicker events={events} maxItems={6} />
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between gap-5">
                <div>
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">ESP32 hardware ready</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mt-1">
                    DS18B20 probe, SIM800L cellular failover and SPIFFS offline buffer. Swap the simulator for a real device without UI changes.
                  </p>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => setIsHardwareBridgeOpen(true)}
                    className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    Firmware &amp; pinout
                  </button>
                  <button
                    onClick={() => setIsTestRunnerOpen(true)}
                    className="w-full py-2 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Run unit tests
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


      <footer className="border-t border-slate-200 px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>ColdChain IoT Monitor · WHO EPI cold-chain specification</span>
        <span>Simulation environment · non-clinical</span>
      </footer>
      </div>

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
