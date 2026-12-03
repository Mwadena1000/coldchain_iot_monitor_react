/**
 * Physical ESP32 IoT Hardware Bridge & Firmware Blueprint
 * Provides production-ready C++ firmware, hardware pinout schematic,
 * and live packet stream inspector for physical ESP32 cold-chain deployment.
 */

import React, { useState } from 'react';
import { Cpu, X, Copy, Check, Terminal, Wifi, ShieldCheck, Database, Zap } from 'lucide-react';
import { Device } from '../../types';
import { ESP32_FIRMWARE_CPP } from './esp32FirmwareCode';

interface Esp32BridgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  devices: Device[];
}

export const Esp32BridgeModal: React.FC<Esp32BridgeModalProps> = ({
  isOpen,
  onClose,
  devices,
}) => {
  const [activeTab, setActiveTab] = useState<'schematic' | 'firmware' | 'packets'>('schematic');
  const [copied, setCopied] = useState<boolean>(false);
  const [selectedDeviceIndex, setSelectedDeviceIndex] = useState<number>(0);

  if (!isOpen) return null;

  const currentDevice = devices[selectedDeviceIndex] || devices[0];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(ESP32_FIRMWARE_CPP);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const samplePacket = {
    deviceId: currentDevice.deviceId,
    temperature: currentDevice.currentTemperature,
    powerStatus: currentDevice.powerStatus,
    batteryPercentage: currentDevice.batteryPercentage,
    doorOpen: currentDevice.doorOpen,
    sensorStatus: currentDevice.sensorStatus,
    connectivity: currentDevice.connectivityStatus,
    bufferedOfflineCount: currentDevice.offlineBuffer.length,
    firmwareVersion: "v1.4.2-EPI",
    rssiDbm: currentDevice.connectivityStatus === 'ONLINE' ? -68 : 0,
    timestamp: Date.now(),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-3 md:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white text-slate-900 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600/30 flex items-center justify-center text-blue-400 border border-blue-500/40">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base leading-tight">ESP32 Hardware Bridge & Firmware Blueprint</h3>
              <p className="text-xs text-slate-500">Physical IoT deployment specifications for rural clinic refrigeration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center justify-between px-6 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex gap-2 py-2">
            <button
              onClick={() => setActiveTab('schematic')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'schematic' 
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hardware Schematic & Pinout
            </button>
            <button
              onClick={() => setActiveTab('firmware')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'firmware' 
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ESP32 C++ / Arduino Firmware
            </button>
            <button
              onClick={() => setActiveTab('packets')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'packets' 
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live Telemetry Packet Inspector
            </button>
          </div>

          <div className="text-xs text-slate-500 font-mono hidden sm:block">
            Target MCU: ESP32-WROOM-32D (Dual-Core 240MHz)
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'schematic' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-200/70">
                  <div className="flex items-center gap-2 text-blue-900 font-semibold text-sm mb-1">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>WHO EPI Compliance</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Designed around WHO Expanded Programme on Immunization standards. 2.0°C to 8.0°C acceptable storage with continuous logging.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-200/70">
                  <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm mb-1">
                    <Database className="w-4 h-4 text-emerald-600" />
                    <span>Offline SPIFFS Flash</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Maintains local flash ring buffer when cellular/Wi-Fi signal drops. Zero data loss during rural telecom tower blackouts.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-amber-50/60 border border-amber-200/70">
                  <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm mb-1">
                    <Zap className="w-4 h-4 text-amber-600" />
                    <span>Solar + Battery Failover</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Monitors mains grid voltage and LiFePO4 battery level. Triggers acoustic buzzer and local LED beacons when grid power fails.
                  </p>
                </div>
              </div>

              {/* Pinout Table */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-4 py-2.5 font-semibold text-xs text-slate-700 uppercase tracking-wider">
                  Hardware Wiring & Peripheral Pin Mapping
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                    <tr>
                      <th className="px-4 py-2.5">Peripheral</th>
                      <th className="px-4 py-2.5">Component / Model</th>
                      <th className="px-4 py-2.5">ESP32 GPIO</th>
                      <th className="px-4 py-2.5">Interface</th>
                      <th className="px-4 py-2.5">Role in Cold-Chain</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    <tr className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-semibold text-blue-600 font-sans">Temperature Sensor</td>
                      <td className="px-4 py-2">Dallas DS18B20 (Waterproof probe)</td>
                      <td className="px-4 py-2 font-bold text-slate-900">GPIO 4</td>
                      <td className="px-4 py-2">1-Wire (4.7kΩ pull-up)</td>
                      <td className="px-4 py-2 font-sans text-slate-600">Refrigeration chamber core temp (±0.1°C)</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-semibold text-amber-600 font-sans">Door Switch</td>
                      <td className="px-4 py-2">Magnetic Reed Switch (Normally Closed)</td>
                      <td className="px-4 py-2 font-bold text-slate-900">GPIO 15</td>
                      <td className="px-4 py-2">Digital Input (Pullup)</td>
                      <td className="px-4 py-2 font-sans text-slate-600">Detects prolonged door opening events</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-semibold text-red-600 font-sans">Acoustic Buzzer</td>
                      <td className="px-4 py-2">Active Piezo Buzzer (5V / 3.3V)</td>
                      <td className="px-4 py-2 font-bold text-slate-900">GPIO 25</td>
                      <td className="px-4 py-2">PWM / Digital Out</td>
                      <td className="px-4 py-2 font-sans text-slate-600">Local audible alarm for clinic staff</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-semibold text-emerald-600 font-sans">Status LEDs</td>
                      <td className="px-4 py-2">Dual Green / Red Status Indicators</td>
                      <td className="px-4 py-2 font-bold text-slate-900">GPIO 26 / 27</td>
                      <td className="px-4 py-2">Digital Out (330Ω)</td>
                      <td className="px-4 py-2 font-sans text-slate-600">Green = Normal, Red = Excursion</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-semibold text-purple-600 font-sans">Cellular Modem</td>
                      <td className="px-4 py-2">SIM800L GPRS Module (MicroSIM)</td>
                      <td className="px-4 py-2 font-bold text-slate-900">GPIO 16 / 17</td>
                      <td className="px-4 py-2">Hardware UART2</td>
                      <td className="px-4 py-2 font-sans text-slate-600">Remote MQTT transmission & SMS failover</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-semibold text-indigo-600 font-sans">Power Monitor</td>
                      <td className="px-4 py-2">Voltage Divider (100kΩ / 100kΩ)</td>
                      <td className="px-4 py-2 font-bold text-slate-900">GPIO 34 (ADC1)</td>
                      <td className="px-4 py-2">Analog In (12-bit)</td>
                      <td className="px-4 py-2 font-sans text-slate-600">Battery percentage & AC mains status</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Direct Replacement Instructions */}
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-2">
                <h4 className="font-semibold text-slate-900 text-sm">How to Transition from Simulation to Physical Hardware:</h4>
                <ol className="list-decimal pl-4 space-y-1 text-slate-600 leading-relaxed">
                  <li>Flash the provided C++ firmware onto the ESP32 using Arduino IDE or PlatformIO.</li>
                  <li>Wire the DS18B20 1-Wire probe with a 4.7kΩ pull-up resistor between GPIO 4 and 3.3V rail.</li>
                  <li>In the firmware config, set your local clinic Wi-Fi credentials or APN for the SIM800L cellular card.</li>
                  <li>Point the MQTT broker URL to this dashboard's websocket bridge or MQTT proxy. The payload schema shown in the Inspector tab matches the simulation 1:1, requiring zero UI changes.</li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'firmware' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600 font-medium">
                  Complete Arduino / PlatformIO sketch with FreeRTOS multitasking and SPIFFS offline buffer:
                </span>
                <button
                  onClick={handleCopyCode}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-md text-xs font-semibold transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied to Clipboard!' : 'Copy Firmware Code'}</span>
                </button>
              </div>

              <div className="relative rounded-lg bg-slate-950 p-4 border border-slate-800 overflow-x-auto text-xs font-mono text-slate-300 max-h-[480px]">
                <pre>{ESP32_FIRMWARE_CPP}</pre>
              </div>
            </div>
          )}

          {activeTab === 'packets' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-semibold text-slate-800">
                    Inspecting Live Node Telemetry Payload
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-500">Device:</label>
                  <select
                    value={selectedDeviceIndex}
                    onChange={(e) => setSelectedDeviceIndex(Number(e.target.value))}
                    className="text-xs px-2 py-1 bg-white border border-slate-300 rounded-md font-medium text-slate-800"
                  >
                    {devices.map((d, i) => (
                      <option key={d.deviceId} value={i}>
                        {d.deviceName} ({d.deviceId})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-400 overflow-x-auto">
                <div className="text-slate-500 mb-2">// Inbound MQTT Payload (topic: coldchain/telemetry/{currentDevice.deviceId})</div>
                <pre>{JSON.stringify(samplePacket, null, 2)}</pre>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Link Status</span>
                  <span className="font-mono font-semibold text-slate-800">{currentDevice.connectivityStatus}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Offline Buffered</span>
                  <span className="font-mono font-semibold text-slate-800">{currentDevice.offlineBuffer.length} pkts</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Current Temp</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {currentDevice.currentTemperature !== null ? `${currentDevice.currentTemperature.toFixed(2)}°C` : 'FAULT'}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Power Rails</span>
                  <span className="font-mono font-semibold text-slate-800">{currentDevice.powerStatus}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex justify-between items-center text-xs text-slate-600 shrink-0">
          <span>ColdChain IoT Architecture · WHO EPI Compatible</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 text-white rounded-md text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Close Blueprint
          </button>
        </div>
      </div>
    </div>
  );
};
