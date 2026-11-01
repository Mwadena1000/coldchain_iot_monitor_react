/**
 * Persistent Storage Service using browser LocalStorage
 * Stores settings, devices, historical readings, alerts, and system event logs safely.
 */

import { Device, ColdChainAlert, SystemNotification, SystemEvent, SimulationSettings, TemperatureReading } from '../types';

const STORAGE_KEYS = {
  SETTINGS: 'coldchain_settings_v1',
  DEVICES: 'coldchain_devices_v1',
  READINGS_PREFIX: 'coldchain_readings_v1_',
  ALERTS: 'coldchain_alerts_v1',
  NOTIFICATIONS: 'coldchain_notifications_v1',
  EVENTS: 'coldchain_events_v1',
};

export const DEFAULT_SETTINGS: SimulationSettings = {
  defaultMinTemp: 2.0,
  defaultMaxTemp: 8.0,
  defaultCriticalLow: -1.0,
  defaultCriticalHigh: 10.0,
  ambientTemperature: 28.0,
  samplingIntervalSeconds: 5,
  simulationSpeedMultiplier: 1,
  soundAlertsEnabled: true,
  simulatedNotificationDelayMs: 1500,
};

export const INITIAL_DEVICES: Device[] = [
  {
    deviceId: 'FRIDGE-001',
    deviceName: 'Vaccine Refrigerator A',
    location: 'Main Clinic - Cold Room 1',
    medications: ['BCG', 'Polio (bOPV)', 'Measles-Rubella (MR)', 'Rotavirus'],
    currentTemperature: 4.6,
    previousTemperature: 4.5,
    targetTemperature: 4.5,
    minimumTemperature: 2.0,
    maximumTemperature: 8.0,
    criticalLowTemperature: -1.0,
    criticalHighTemperature: 10.0,
    batteryPercentage: 98,
    connectivityStatus: 'ONLINE',
    powerStatus: 'MAINS_AC',
    sensorStatus: 'OPERATIONAL',
    deviceStatus: 'NORMAL',
    doorOpen: false,
    lastReadingTimestamp: Date.now(),
    offlineBuffer: [],
    compressorState: 'COOLING',
    driftRate: 0.05,
  },
  {
    deviceId: 'FRIDGE-002',
    deviceName: 'Vaccine Refrigerator B',
    location: 'Pharmacy Depot - Room 204',
    medications: ['Hepatitis B', 'Pentavalent (DTP-HepB-Hib)', 'PCV-13', 'HPV'],
    currentTemperature: 5.1,
    previousTemperature: 5.0,
    targetTemperature: 4.8,
    minimumTemperature: 2.0,
    maximumTemperature: 8.0,
    criticalLowTemperature: -1.0,
    criticalHighTemperature: 10.0,
    batteryPercentage: 92,
    connectivityStatus: 'ONLINE',
    powerStatus: 'MAINS_AC',
    sensorStatus: 'OPERATIONAL',
    deviceStatus: 'NORMAL',
    doorOpen: false,
    lastReadingTimestamp: Date.now(),
    offlineBuffer: [],
    compressorState: 'IDLE',
    driftRate: 0.04,
  },
  {
    deviceId: 'FRIDGE-003',
    deviceName: 'Medication Refrigerator C',
    location: 'Outreach & Emergency Storage',
    medications: ['Insulin (Regular & NPH)', 'Oxytocin Injection', 'Snake Antivenom', 'Rabies Vaccine'],
    currentTemperature: 4.2,
    previousTemperature: 4.3,
    targetTemperature: 4.2,
    minimumTemperature: 2.0,
    maximumTemperature: 8.0,
    criticalLowTemperature: -1.0,
    criticalHighTemperature: 10.0,
    batteryPercentage: 88,
    connectivityStatus: 'ONLINE',
    powerStatus: 'MAINS_AC',
    sensorStatus: 'OPERATIONAL',
    deviceStatus: 'NORMAL',
    doorOpen: false,
    lastReadingTimestamp: Date.now(),
    offlineBuffer: [],
    compressorState: 'COOLING',
    driftRate: 0.06,
  },
];

export class StorageService {
  public static loadSettings(): SimulationSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
      }
    } catch (e) {
      console.warn('Failed to parse settings from storage, resetting to defaults', e);
    }
    return { ...DEFAULT_SETTINGS };
  }

  public static saveSettings(settings: SimulationSettings): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  }

  public static loadDevices(): Device[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.DEVICES);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse devices from storage, using initial device fleet', e);
    }
    return JSON.parse(JSON.stringify(INITIAL_DEVICES));
  }

  public static saveDevices(devices: Device[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(devices));
    } catch (e) {
      console.error('Failed to save devices', e);
    }
  }

  public static loadReadings(deviceId: string): TemperatureReading[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.READINGS_PREFIX + deviceId);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn(`Failed to parse readings for ${deviceId}`, e);
    }
    return [];
  }

  public static saveReadings(deviceId: string, readings: TemperatureReading[]): void {
    try {
      // Keep up to 1000 latest readings per device in local storage to prevent quota limits
      const trimmed = readings.slice(-1000);
      localStorage.setItem(STORAGE_KEYS.READINGS_PREFIX + deviceId, JSON.stringify(trimmed));
    } catch (e) {
      console.error(`Failed to save readings for ${deviceId}`, e);
    }
  }

  public static loadAlerts(): ColdChainAlert[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ALERTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse alerts from storage', e);
    }
    return [];
  }

  public static saveAlerts(alerts: ColdChainAlert[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts.slice(-200)));
    } catch (e) {
      console.error('Failed to save alerts', e);
    }
  }

  public static loadNotifications(): SystemNotification[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse notifications from storage', e);
    }
    return [];
  }

  public static saveNotifications(notifications: SystemNotification[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications.slice(-150)));
    } catch (e) {
      console.error('Failed to save notifications', e);
    }
  }

  public static loadEvents(): SystemEvent[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse events from storage', e);
    }
    return [];
  }

  public static saveEvents(events: SystemEvent[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events.slice(-300)));
    } catch (e) {
      console.error('Failed to save events', e);
    }
  }

  public static resetAll(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      localStorage.removeItem(STORAGE_KEYS.DEVICES);
      localStorage.removeItem(STORAGE_KEYS.ALERTS);
      localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
      localStorage.removeItem(STORAGE_KEYS.EVENTS);
      INITIAL_DEVICES.forEach(d => {
        localStorage.removeItem(STORAGE_KEYS.READINGS_PREFIX + d.deviceId);
      });
    } catch (e) {
      console.error('Failed to reset storage', e);
    }
  }
}
