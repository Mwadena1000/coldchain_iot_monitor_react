/**
 * Central IoT Simulation Engine
 * Manages device fleet lifecycle, thermal dynamics stepping, offline buffering,
 * excursion monitoring, and scenario preset orchestration.
 */

import { 
  Device, 
  TemperatureReading, 
  ColdChainAlert, 
  SystemNotification, 
  SystemEvent, 
  SimulationSettings,
  ScenarioPresetId 
} from '../types';
import { ThermalPhysics } from './thermalPhysics';
import { ExcursionService } from '../services/excursionService';
import { NotificationService } from '../services/notificationService';
import { AudioAlarmService } from '../services/audioAlarmService';
import { StorageService, DEFAULT_SETTINGS } from '../services/storageService';

export interface SimulationStateListener {
  onTick: (
    devices: Device[],
    readingsMap: Record<string, TemperatureReading[]>,
    alerts: ColdChainAlert[],
    notifications: SystemNotification[],
    events: SystemEvent[]
  ) => void;
}

export class SimulationEngine {
  private isRunning: boolean = false;
  private timerId: any = null;
  private settings: SimulationSettings;
  private devices: Device[];
  private readingsMap: Record<string, TemperatureReading[]> = {};
  private alerts: ColdChainAlert[] = [];
  private notifications: SystemNotification[] = [];
  private events: SystemEvent[] = [];
  private listeners: Set<SimulationStateListener> = new Set();
  private lastSaveTime: number = 0;

  constructor() {
    this.settings = StorageService.loadSettings();
    this.devices = StorageService.loadDevices();
    this.alerts = StorageService.loadAlerts();
    this.notifications = StorageService.loadNotifications();
    this.events = StorageService.loadEvents();

    // Hydrate readings history for each device
    this.devices.forEach(d => {
      const stored = StorageService.loadReadings(d.deviceId);
      if (stored.length > 0) {
        this.readingsMap[d.deviceId] = stored;
      } else {
        // Seed with 15 initial readings around normal target for immediate charts
        this.readingsMap[d.deviceId] = this.generateSeedReadings(d);
      }
    });
  }

  private generateSeedReadings(device: Device): TemperatureReading[] {
    const readings: TemperatureReading[] = [];
    const now = Date.now();
    const intervalMs = this.settings.samplingIntervalSeconds * 1000;
    const baseTemp = device.targetTemperature;

    for (let i = 15; i >= 0; i--) {
      const ts = now - (i * intervalMs);
      const temp = Number((baseTemp + (Math.sin(i * 0.5) * 0.4) + (Math.random() - 0.5) * 0.2).toFixed(2));
      readings.push({
        id: `INIT-${device.deviceId}-${ts}`,
        deviceId: device.deviceId,
        temperature: temp,
        timestamp: ts,
        isExcursion: false,
        powerStatus: device.powerStatus,
        batteryPercentage: device.batteryPercentage,
        doorOpen: false,
      });
    }
    return readings;
  }

  public subscribe(listener: SimulationStateListener): () => void {
    this.listeners.add(listener);
    // Initial emit
    listener.onTick(this.devices, this.readingsMap, this.alerts, this.notifications, this.events);
    return () => this.listeners.delete(listener);
  }

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.scheduleNextTick();
  }

  public pause(): void {
    this.isRunning = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public togglePlayPause(): boolean {
    if (this.isRunning) {
      this.pause();
    } else {
      this.start();
    }
    return this.isRunning;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  public getSettings(): SimulationSettings {
    return { ...this.settings };
  }

  public getDevices(): Device[] {
    return JSON.parse(JSON.stringify(this.devices));
  }

  public getReadings(): Record<string, TemperatureReading[]> {
    return { ...this.readingsMap };
  }

  public getAlerts(): ColdChainAlert[] {
    return [...this.alerts];
  }

  public getNotifications(): SystemNotification[] {
    return [...this.notifications];
  }

  public getEvents(): SystemEvent[] {
    return [...this.events];
  }

  public updateSettings(newSettings: Partial<SimulationSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
    StorageService.saveSettings(this.settings);
    // If running, reschedule with new interval/speed
    if (this.isRunning) {
      this.pause();
      this.start();
    }
    this.emitState();
  }

  private scheduleNextTick(): void {
    if (!this.isRunning) return;
    const baseIntervalMs = this.settings.samplingIntervalSeconds * 1000;
    const effectiveIntervalMs = Math.max(250, baseIntervalMs / Math.max(1, this.settings.simulationSpeedMultiplier));

    this.timerId = setTimeout(() => {
      this.step();
      this.scheduleNextTick();
    }, effectiveIntervalMs);
  }

  /**
   * Executes one discrete simulation step across all devices.
   */
  public step(): void {
    const now = Date.now();
    const deltaSeconds = this.settings.samplingIntervalSeconds;

    this.devices = this.devices.map(device => {
      // 1. Calculate thermal state
      const thermalResult = ThermalPhysics.calculateNextStep(
        device,
        this.settings.ambientTemperature,
        deltaSeconds
      );

      const isOffline = device.connectivityStatus === 'OFFLINE';

      // 2. Build temperature reading
      const reading: TemperatureReading = {
        id: `RDG-${device.deviceId}-${now}`,
        deviceId: device.deviceId,
        temperature: thermalResult.nextTemperature,
        timestamp: now,
        isExcursion: false,
        powerStatus: thermalResult.powerStatus,
        batteryPercentage: thermalResult.batteryPercentage,
        doorOpen: device.doorOpen,
        bufferedOffline: isOffline,
      };

      // 3. Update device object
      const updatedDevice: Device = {
        ...device,
        previousTemperature: device.currentTemperature,
        currentTemperature: thermalResult.nextTemperature,
        compressorState: thermalResult.compressorState,
        batteryPercentage: thermalResult.batteryPercentage,
        powerStatus: thermalResult.powerStatus,
        lastReadingTimestamp: now,
      };

      // 4. Handle Offline Telemetry Buffering
      if (isOffline) {
        // Append to on-device memory buffer
        updatedDevice.offlineBuffer = [...updatedDevice.offlineBuffer, reading].slice(-300);
      } else {
        // Device is ONLINE
        const existingReadings = this.readingsMap[device.deviceId] || [];
        
        // If device has buffered offline readings, synchronize them!
        if (updatedDevice.offlineBuffer.length > 0) {
          const buffered = updatedDevice.offlineBuffer;
          updatedDevice.offlineBuffer = [];
          this.readingsMap[device.deviceId] = [...existingReadings, ...buffered, reading].slice(-1000);
          
          this.events.unshift({
            eventId: `EVT-SYNC-${now}`,
            deviceId: device.deviceId,
            deviceName: device.deviceName,
            eventType: 'READING_RECEIVED',
            description: `Synchronized ${buffered.length} offline buffered readings from ${device.deviceName}`,
            severity: 'INFO',
            timestamp: now,
          });

          // Flush queued offline notifications
          this.notifications = NotificationService.flushPendingOnReconnect(
            this.notifications,
            device.deviceId,
            (updatedNotifs) => {
              this.notifications = updatedNotifs;
              this.emitState();
            }
          );
        } else {
          this.readingsMap[device.deviceId] = [...existingReadings, reading].slice(-1000);
        }
      }

      // 5. Excursion Evaluation
      const evalResult = ExcursionService.evaluateReading(
        updatedDevice,
        this.alerts,
        this.events
      );

      updatedDevice.deviceStatus = isOffline ? 'OFFLINE' : evalResult.deviceStatus;
      this.alerts = evalResult.updatedAlerts;
      
      if (evalResult.newEvents.length > 0) {
        this.events = [...evalResult.newEvents, ...this.events].slice(0, 300);
      }

      // 6. Sound alarm triggers
      if (evalResult.triggeredSeverity === 'CRITICAL') {
        AudioAlarmService.playCriticalBuzzer(this.settings.soundAlertsEnabled);
      } else if (evalResult.triggeredSeverity === 'WARNING') {
        AudioAlarmService.playWarningChime(this.settings.soundAlertsEnabled);
      }

      // 7. Dispatch notifications for excursions
      if (evalResult.triggeredSeverity) {
        const notifType = evalResult.triggeredSeverity === 'CRITICAL' ? 'CRITICAL_EXCURSION' : 'TEMPERATURE_WARNING';
        this.notifications = NotificationService.enqueueNotification(
          this.notifications,
          updatedDevice,
          notifType,
          evalResult.triggeredSeverity,
          `${evalResult.triggeredSeverity} Excursion on ${updatedDevice.deviceName}: ${updatedDevice.currentTemperature?.toFixed(1) ?? 'Fault'}°C`,
          'SMS',
          this.settings.simulatedNotificationDelayMs,
          (updated) => {
            this.notifications = updated;
            this.emitState();
          }
        );
      }

      return updatedDevice;
    });

    // Throttled persistence (every 5 seconds)
    if (now - this.lastSaveTime > 5000) {
      this.persistData();
      this.lastSaveTime = now;
    }

    this.emitState();
  }

  private persistData(): void {
    StorageService.saveDevices(this.devices);
    StorageService.saveAlerts(this.alerts);
    StorageService.saveNotifications(this.notifications);
    StorageService.saveEvents(this.events);
    this.devices.forEach(d => {
      if (this.readingsMap[d.deviceId]) {
        StorageService.saveReadings(d.deviceId, this.readingsMap[d.deviceId]);
      }
    });
  }

  private emitState(): void {
    this.listeners.forEach(listener => {
      listener.onTick(
        [...this.devices],
        { ...this.readingsMap },
        [...this.alerts],
        [...this.notifications],
        [...this.events]
      );
    });
  }

  // ==========================================
  // Interactive Simulation Controls (Sim Lab)
  // ==========================================

  public setDeviceTemperature(deviceId: string, temp: number): void {
    this.devices = this.devices.map(d => {
      if (d.deviceId === deviceId) {
        return { ...d, currentTemperature: Number(temp.toFixed(2)) };
      }
      return d;
    });
    this.step();
  }

  public adjustDeviceTemperature(deviceId: string, delta: number): void {
    this.devices = this.devices.map(d => {
      if (d.deviceId === deviceId) {
        const cur = d.currentTemperature ?? d.targetTemperature;
        return { ...d, currentTemperature: Number((cur + delta).toFixed(2)) };
      }
      return d;
    });
    this.step();
  }

  public setTargetTemperature(deviceId: string, target: number): void {
    this.devices = this.devices.map(d => {
      if (d.deviceId === deviceId) {
        return { ...d, targetTemperature: Number(target.toFixed(2)) };
      }
      return d;
    });
    this.emitState();
  }

  public toggleDoor(deviceId: string): void {
    const now = Date.now();
    this.devices = this.devices.map(d => {
      if (d.deviceId === deviceId) {
        const nextState = !d.doorOpen;
        this.events.unshift({
          eventId: `EVT-DOOR-${now}`,
          deviceId: d.deviceId,
          deviceName: d.deviceName,
          eventType: nextState ? 'DOOR_OPENED' : 'DOOR_CLOSED',
          description: `Refrigerator door was ${nextState ? 'OPENED' : 'CLOSED'} on ${d.deviceName}`,
          severity: nextState ? 'WARNING' : 'INFO',
          timestamp: now,
        });
        return { ...d, doorOpen: nextState };
      }
      return d;
    });
    AudioAlarmService.playActionFeedback(this.settings.soundAlertsEnabled);
    this.step();
  }

  public togglePower(deviceId: string): void {
    const now = Date.now();
    this.devices = this.devices.map(d => {
      if (d.deviceId === deviceId) {
        const isFailing = d.powerStatus === 'MAINS_AC';
        const nextStatus = isFailing ? 'POWER_FAILURE' : 'MAINS_AC';

        this.events.unshift({
          eventId: `EVT-PWR-${now}`,
          deviceId: d.deviceId,
          deviceName: d.deviceName,
          eventType: isFailing ? 'POWER_FAILURE' : 'POWER_RESTORED',
          description: `Grid AC power was ${isFailing ? 'DISRUPTED (Power Cut)' : 'RESTORED'} to ${d.deviceName}`,
          severity: isFailing ? 'CRITICAL' : 'INFO',
          timestamp: now,
        });

        if (isFailing) {
          this.notifications = NotificationService.enqueueNotification(
            this.notifications,
            d,
            'POWER_FAILURE',
            'CRITICAL',
            `POWER OUTAGE DETECTED on ${d.deviceName}. Clinic grid cut. Battery active.`,
            'SMS',
            this.settings.simulatedNotificationDelayMs,
            (updated) => { this.notifications = updated; this.emitState(); }
          );
        }

        return { ...d, powerStatus: nextStatus };
      }
      return d;
    });
    AudioAlarmService.playActionFeedback(this.settings.soundAlertsEnabled);
    this.step();
  }

  public toggleSensor(deviceId: string): void {
    const now = Date.now();
    this.devices = this.devices.map(d => {
      if (d.deviceId === deviceId) {
        const isFaulty = d.sensorStatus === 'OPERATIONAL';
        const nextStatus = isFaulty ? 'FAULTY' : 'OPERATIONAL';

        this.events.unshift({
          eventId: `EVT-SNS-${now}`,
          deviceId: d.deviceId,
          deviceName: d.deviceName,
          eventType: isFaulty ? 'SENSOR_FAILURE' : 'SENSOR_RESTORED',
          description: `DS18B20 digital sensor was set to ${isFaulty ? 'FAULTY (Wire Disconnected)' : 'OPERATIONAL'} on ${d.deviceName}`,
          severity: isFaulty ? 'CRITICAL' : 'INFO',
          timestamp: now,
        });

        return { 
          ...d, 
          sensorStatus: nextStatus,
          currentTemperature: isFaulty ? null : d.targetTemperature 
        };
      }
      return d;
    });
    AudioAlarmService.playActionFeedback(this.settings.soundAlertsEnabled);
    this.step();
  }

  public toggleConnectivity(deviceId: string): void {
    const now = Date.now();
    this.devices = this.devices.map(d => {
      if (d.deviceId === deviceId) {
        const isDisconnecting = d.connectivityStatus === 'ONLINE';
        const nextStatus = isDisconnecting ? 'OFFLINE' : 'ONLINE';

        this.events.unshift({
          eventId: `EVT-CONN-${now}`,
          deviceId: d.deviceId,
          deviceName: d.deviceName,
          eventType: isDisconnecting ? 'DEVICE_DISCONNECTED' : 'DEVICE_RECONNECTED',
          description: `Cellular GSM connection ${isDisconnecting ? 'LOST' : 'RESTORED'} on ${d.deviceName}`,
          severity: isDisconnecting ? 'WARNING' : 'INFO',
          timestamp: now,
        });

        if (!isDisconnecting) {
          // Reconnecting - flush notifications
          this.notifications = NotificationService.flushPendingOnReconnect(
            this.notifications,
            d.deviceId,
            (updated) => { this.notifications = updated; this.emitState(); }
          );
        }

        return { ...d, connectivityStatus: nextStatus };
      }
      return d;
    });
    AudioAlarmService.playActionFeedback(this.settings.soundAlertsEnabled);
    this.step();
  }

  // ==========================================
  // Scenario Presets (9 Required Presets)
  // ==========================================

  public applyScenarioPreset(preset: ScenarioPresetId, targetDeviceId?: string): void {
    const now = Date.now();
    const targetId = targetDeviceId || this.devices[0].deviceId;

    switch (preset) {
      case 'NORMAL_OPERATION':
        this.devices = this.devices.map(d => {
          if (!targetDeviceId || d.deviceId === targetId) {
            return {
              ...d,
              currentTemperature: d.targetTemperature,
              powerStatus: 'MAINS_AC',
              sensorStatus: 'OPERATIONAL',
              connectivityStatus: 'ONLINE',
              doorOpen: false,
              batteryPercentage: 98,
            };
          }
          return d;
        });
        break;

      case 'GRADUAL_INCREASE':
        this.devices = this.devices.map(d => {
          if (d.deviceId === targetId) {
            return {
              ...d,
              currentTemperature: Number(((d.currentTemperature ?? 5) + 2.5).toFixed(2)),
              compressorState: 'IDLE',
            };
          }
          return d;
        });
        break;

      case 'GRADUAL_DECREASE':
        this.devices = this.devices.map(d => {
          if (d.deviceId === targetId) {
            return {
              ...d,
              currentTemperature: Number(((d.currentTemperature ?? 5) - 2.8).toFixed(2)),
              compressorState: 'COOLING',
            };
          }
          return d;
        });
        break;

      case 'DOOR_LEFT_OPEN':
        this.devices = this.devices.map(d => {
          if (d.deviceId === targetId) {
            return {
              ...d,
              doorOpen: true,
              currentTemperature: Number(((d.currentTemperature ?? 5) + 3.8).toFixed(2)),
            };
          }
          return d;
        });
        this.events.unshift({
          eventId: `EVT-SCEN-DOOR-${now}`,
          deviceId: targetId,
          deviceName: this.devices.find(d => d.deviceId === targetId)?.deviceName || '',
          eventType: 'DOOR_OPENED',
          description: `Preset Applied: Refrigerator door left open simulation activated`,
          severity: 'WARNING',
          timestamp: now,
        });
        break;

      case 'POWER_FAILURE':
        this.devices = this.devices.map(d => {
          if (d.deviceId === targetId) {
            return {
              ...d,
              powerStatus: 'POWER_FAILURE',
              currentTemperature: 9.2,
            };
          }
          return d;
        });
        this.events.unshift({
          eventId: `EVT-SCEN-PWR-${now}`,
          deviceId: targetId,
          deviceName: this.devices.find(d => d.deviceId === targetId)?.deviceName || '',
          eventType: 'POWER_FAILURE',
          description: `Preset Applied: Clinic power failure triggered. Compressor stopped.`,
          severity: 'CRITICAL',
          timestamp: now,
        });
        break;

      case 'CONNECTIVITY_FAILURE':
        this.devices = this.devices.map(d => {
          if (d.deviceId === targetId) {
            return {
              ...d,
              connectivityStatus: 'OFFLINE',
            };
          }
          return d;
        });
        this.events.unshift({
          eventId: `EVT-SCEN-CONN-${now}`,
          deviceId: targetId,
          deviceName: this.devices.find(d => d.deviceId === targetId)?.deviceName || '',
          eventType: 'DEVICE_DISCONNECTED',
          description: `Preset Applied: Rural GSM base-station link down. Local buffer engaged.`,
          severity: 'WARNING',
          timestamp: now,
        });
        break;

      case 'SENSOR_FAILURE':
        this.devices = this.devices.map(d => {
          if (d.deviceId === targetId) {
            return {
              ...d,
              sensorStatus: 'FAULTY',
              currentTemperature: null,
            };
          }
          return d;
        });
        this.events.unshift({
          eventId: `EVT-SCEN-SNS-${now}`,
          deviceId: targetId,
          deviceName: this.devices.find(d => d.deviceId === targetId)?.deviceName || '',
          eventType: 'SENSOR_FAILURE',
          description: `Preset Applied: DS18B20 1-Wire CRC check failed. Sensor fault active.`,
          severity: 'CRITICAL',
          timestamp: now,
        });
        break;

      case 'CRITICAL_EXCURSION':
        this.devices = this.devices.map(d => {
          if (d.deviceId === targetId) {
            return {
              ...d,
              currentTemperature: 12.8, // > 10.0°C Critical
              powerStatus: 'POWER_FAILURE',
              doorOpen: true,
            };
          }
          return d;
        });
        this.events.unshift({
          eventId: `EVT-SCEN-CRIT-${now}`,
          deviceId: targetId,
          deviceName: this.devices.find(d => d.deviceId === targetId)?.deviceName || '',
          eventType: 'EXCURSION_DETECTED',
          description: `Preset Applied: Critical high excursion (> 10°C) injected into ${targetId}`,
          severity: 'CRITICAL',
          timestamp: now,
        });
        break;

      case 'EXCURSION_RECOVERY':
        this.devices = this.devices.map(d => {
          if (d.deviceId === targetId) {
            return {
              ...d,
              currentTemperature: 4.8,
              powerStatus: 'MAINS_AC',
              sensorStatus: 'OPERATIONAL',
              connectivityStatus: 'ONLINE',
              doorOpen: false,
              batteryPercentage: 95,
            };
          }
          return d;
        });
        this.events.unshift({
          eventId: `EVT-SCEN-REC-${now}`,
          deviceId: targetId,
          deviceName: this.devices.find(d => d.deviceId === targetId)?.deviceName || '',
          eventType: 'EXCURSION_RESOLVED',
          description: `Preset Applied: Emergency recovery invoked. Temp restored to 4.8°C`,
          severity: 'INFO',
          timestamp: now,
        });
        break;
    }

    AudioAlarmService.playActionFeedback(this.settings.soundAlertsEnabled);
    this.step();
  }

  public acknowledgeAlert(alertId: string, user: string = 'Clinic Officer'): void {
    const { alerts, acknowledgedAlert } = ExcursionService.acknowledgeAlert(alertId, this.alerts, user);
    this.alerts = alerts;

    if (acknowledgedAlert) {
      this.events.unshift({
        eventId: `EVT-ACK-${Date.now()}`,
        deviceId: acknowledgedAlert.deviceId,
        deviceName: acknowledgedAlert.deviceName,
        eventType: 'ALERT_ACKNOWLEDGED',
        description: `Alert acknowledged by ${user} (${acknowledgedAlert.message})`,
        severity: 'INFO',
        timestamp: Date.now(),
      });
    }

    AudioAlarmService.playActionFeedback(this.settings.soundAlertsEnabled);
    this.emitState();
  }

  public acknowledgeNotification(notificationId: string): void {
    this.notifications = NotificationService.acknowledgeNotification(this.notifications, notificationId);
    this.emitState();
  }

  public resetSimulation(): void {
    this.pause();
    StorageService.resetAll();
    NotificationService.clearTimers();
    
    this.settings = { ...DEFAULT_SETTINGS };
    this.devices = StorageService.loadDevices();
    this.alerts = [];
    this.notifications = [];
    this.events = [];
    this.readingsMap = {};

    this.devices.forEach(d => {
      this.readingsMap[d.deviceId] = this.generateSeedReadings(d);
    });

    this.persistData();
    this.emitState();
    this.start();
  }
}

// Global Singleton Instance
export const simulationEngine = new SimulationEngine();
