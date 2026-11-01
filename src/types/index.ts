/**
 * Core type definitions for Smart Medication Cold-Chain Monitoring System
 */

export type DeviceStatus = 'NORMAL' | 'WARNING' | 'CRITICAL' | 'OFFLINE' | 'SENSOR_FAULT';
export type ConnectivityStatus = 'ONLINE' | 'OFFLINE';
export type PowerStatus = 'MAINS_AC' | 'BATTERY_BACKUP' | 'POWER_FAILURE';
export type SensorStatus = 'OPERATIONAL' | 'FAULTY';
export type AlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
export type NotificationDeliveryStatus = 'PENDING' | 'DELIVERED' | 'FAILED';

export interface TemperatureReading {
  id: string;
  deviceId: string;
  temperature: number | null; // null represents sensor fault / CRC error
  timestamp: number; // Unix timestamp ms
  isExcursion: boolean;
  powerStatus: PowerStatus;
  batteryPercentage: number;
  doorOpen: boolean;
  bufferedOffline?: boolean;
}

export interface Device {
  deviceId: string;
  deviceName: string;
  location: string;
  medications: string[]; // e.g. "BCG, Measles-Rubella, Polio"
  currentTemperature: number | null;
  previousTemperature: number | null;
  targetTemperature: number; // typically 4.5 - 5.0 °C
  
  // Acceptable operational bounds (WHO Expanded Programme on Immunization standards)
  minimumTemperature: number; // default: 2.0 °C
  maximumTemperature: number; // default: 8.0 °C
  
  // Critical emergency thresholds
  criticalLowTemperature: number; // default: -1.0 °C
  criticalHighTemperature: number; // default: 10.0 °C
  
  batteryPercentage: number;
  connectivityStatus: ConnectivityStatus;
  powerStatus: PowerStatus;
  sensorStatus: SensorStatus;
  deviceStatus: DeviceStatus;
  doorOpen: boolean;
  
  lastReadingTimestamp: number;
  
  // Local telemetry buffer (simulates on-device EEPROM / Flash storage when offline)
  offlineBuffer: TemperatureReading[];
  
  // Physical thermal model internal state
  compressorState: 'COOLING' | 'IDLE';
  driftRate: number; // °C per minute (e.g. ambient leakage)
}

export interface ColdChainAlert {
  alertId: string;
  deviceId: string;
  deviceName: string;
  severity: AlertSeverity;
  alertType: 'HIGH_TEMPERATURE' | 'LOW_TEMPERATURE' | 'CRITICAL_HIGH' | 'CRITICAL_LOW' | 'POWER_FAILURE' | 'SENSOR_FAULT' | 'DEVICE_OFFLINE';
  temperatureAtTrigger: number | null;
  peakTemperature: number | null; // maximum or minimum reached during excursion
  startTime: number;
  durationSeconds: number;
  status: AlertStatus;
  acknowledged: boolean;
  acknowledgedAt?: number;
  acknowledgedBy?: string;
  resolvedAt?: number;
  message: string;
}

export interface SystemNotification {
  notificationId: string;
  deviceId: string;
  notificationType: 'TEMPERATURE_WARNING' | 'CRITICAL_EXCURSION' | 'DEVICE_OFFLINE' | 'POWER_FAILURE' | 'SENSOR_FAILURE' | 'TEMPERATURE_RECOVERY' | 'CONNECTIVITY_RESTORED';
  severity: AlertSeverity;
  message: string;
  timestamp: number;
  deliveryStatus: NotificationDeliveryStatus;
  acknowledged: boolean;
  channel: 'SMS' | 'PUSH' | 'LOCAL_BUZZER';
}

export interface SystemEvent {
  eventId: string;
  deviceId: string;
  deviceName: string;
  eventType: 
    | 'READING_RECEIVED' 
    | 'EXCURSION_DETECTED' 
    | 'EXCURSION_RESOLVED' 
    | 'DEVICE_DISCONNECTED' 
    | 'DEVICE_RECONNECTED' 
    | 'POWER_FAILURE' 
    | 'POWER_RESTORED' 
    | 'SENSOR_FAILURE' 
    | 'SENSOR_RESTORED' 
    | 'DOOR_OPENED' 
    | 'DOOR_CLOSED' 
    | 'NOTIFICATION_DELIVERED' 
    | 'ALERT_ACKNOWLEDGED';
  description: string;
  severity: AlertSeverity;
  timestamp: number;
}

export interface SimulationSettings {
  defaultMinTemp: number; // 2.0 °C
  defaultMaxTemp: number; // 8.0 °C
  defaultCriticalLow: number; // -1.0 °C
  defaultCriticalHigh: number; // 10.0 °C
  ambientTemperature: number; // 28.0 °C (typical tropical/rural ambient)
  samplingIntervalSeconds: number; // default: 5s
  simulationSpeedMultiplier: number; // 1x, 2x, 5x, 10x
  soundAlertsEnabled: boolean;
  simulatedNotificationDelayMs: number; // 1500 ms
}

export type ScenarioPresetId = 
  | 'NORMAL_OPERATION'
  | 'GRADUAL_INCREASE'
  | 'GRADUAL_DECREASE'
  | 'DOOR_LEFT_OPEN'
  | 'POWER_FAILURE'
  | 'CONNECTIVITY_FAILURE'
  | 'SENSOR_FAILURE'
  | 'CRITICAL_EXCURSION'
  | 'EXCURSION_RECOVERY';
