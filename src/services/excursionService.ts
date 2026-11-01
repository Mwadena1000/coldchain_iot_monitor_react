/**
 * Temperature Excursion Detection & Alert Lifecycle Service
 * Enforces WHO EPI cold chain standards:
 * - Acceptable Range: 2.0°C to 8.0°C
 * - Critical High: > 10.0°C
 * - Critical Low: < -1.0°C
 *
 * Implements finite state machine:
 * NORMAL -> WARNING -> CRITICAL -> RECOVERED -> RESOLVED
 * Features alert deduplication, peak temperature tracking, and independent acknowledgment.
 */

import { Device, DeviceStatus, ColdChainAlert, AlertSeverity, SystemEvent } from '../types';

export interface ExcursionEvaluationResult {
  deviceStatus: DeviceStatus;
  updatedAlerts: ColdChainAlert[];
  newEvents: SystemEvent[];
  triggeredSeverity: AlertSeverity | null; // For audio alarms
}

export class ExcursionService {
  /**
   * Evaluates current reading for a device against thresholds and active alerts.
   */
  public static evaluateReading(
    device: Device,
    activeAlerts: ColdChainAlert[],
    allEvents: SystemEvent[]
  ): ExcursionEvaluationResult {
    const temp = device.currentTemperature;
    const now = Date.now();
    const newEvents: SystemEvent[] = [];
    let updatedAlerts = [...activeAlerts];
    let triggeredSeverity: AlertSeverity | null = null;

    // 1. Check for Sensor Fault
    if (device.sensorStatus === 'FAULTY' || temp === null || isNaN(temp)) {
      // Find or create sensor fault alert
      const existingFaultAlert = updatedAlerts.find(
        a => a.deviceId === device.deviceId && a.alertType === 'SENSOR_FAULT' && a.status !== 'RESOLVED'
      );

      if (!existingFaultAlert) {
        const alert: ColdChainAlert = {
          alertId: `ALT-SF-${device.deviceId}-${now}`,
          deviceId: device.deviceId,
          deviceName: device.deviceName,
          severity: 'CRITICAL',
          alertType: 'SENSOR_FAULT',
          temperatureAtTrigger: null,
          peakTemperature: null,
          startTime: now,
          durationSeconds: 0,
          status: 'ACTIVE',
          acknowledged: false,
          message: `DS18B20 1-Wire temperature sensor fault detected on ${device.deviceName}. Telemetry invalid.`,
        };
        updatedAlerts.push(alert);
        triggeredSeverity = 'CRITICAL';

        newEvents.push({
          eventId: `EVT-SF-${now}`,
          deviceId: device.deviceId,
          deviceName: device.deviceName,
          eventType: 'SENSOR_FAILURE',
          description: `Temperature sensor entered fault state on ${device.deviceName}`,
          severity: 'CRITICAL',
          timestamp: now,
        });
      }

      return {
        deviceStatus: 'SENSOR_FAULT',
        updatedAlerts,
        newEvents,
        triggeredSeverity,
      };
    }

    // If sensor was faulty and is now operational, resolve sensor fault alert
    const faultAlertIndex = updatedAlerts.findIndex(
      a => a.deviceId === device.deviceId && a.alertType === 'SENSOR_FAULT' && a.status !== 'RESOLVED'
    );
    if (faultAlertIndex !== -1) {
      const fa = updatedAlerts[faultAlertIndex];
      updatedAlerts[faultAlertIndex] = {
        ...fa,
        status: 'RESOLVED',
        resolvedAt: now,
        durationSeconds: Math.round((now - fa.startTime) / 1000),
      };
      newEvents.push({
        eventId: `EVT-SR-${now}`,
        deviceId: device.deviceId,
        deviceName: device.deviceName,
        eventType: 'SENSOR_RESTORED',
        description: `Temperature sensor restored to operational on ${device.deviceName}`,
        severity: 'INFO',
        timestamp: now,
      });
    }

    // 2. Classify current temperature against device thresholds
    const isCriticalHigh = temp > device.criticalHighTemperature;
    const isCriticalLow = temp < device.criticalLowTemperature;
    const isWarningHigh = temp > device.maximumTemperature && !isCriticalHigh;
    const isWarningLow = temp < device.minimumTemperature && !isCriticalLow;
    const isExcursion = isCriticalHigh || isCriticalLow || isWarningHigh || isWarningLow;

    let deviceStatus: DeviceStatus = 'NORMAL';
    if (isCriticalHigh || isCriticalLow) {
      deviceStatus = 'CRITICAL';
    } else if (isWarningHigh || isWarningLow) {
      deviceStatus = 'WARNING';
    }

    // 3. Find any active temperature alert for this device
    const activeTempAlertIndex = updatedAlerts.findIndex(
      a => a.deviceId === device.deviceId && 
           ['HIGH_TEMPERATURE', 'LOW_TEMPERATURE', 'CRITICAL_HIGH', 'CRITICAL_LOW'].includes(a.alertType) &&
           a.status !== 'RESOLVED'
    );

    if (isExcursion) {
      const alertType = isCriticalHigh 
        ? 'CRITICAL_HIGH' 
        : isCriticalLow 
        ? 'CRITICAL_LOW' 
        : isWarningHigh 
        ? 'HIGH_TEMPERATURE' 
        : 'LOW_TEMPERATURE';
        
      const severity: AlertSeverity = (isCriticalHigh || isCriticalLow) ? 'CRITICAL' : 'WARNING';

      if (activeTempAlertIndex === -1) {
        // New Excursion Detected!
        const newAlert: ColdChainAlert = {
          alertId: `ALT-EX-${device.deviceId}-${now}`,
          deviceId: device.deviceId,
          deviceName: device.deviceName,
          severity,
          alertType,
          temperatureAtTrigger: temp,
          peakTemperature: temp,
          startTime: now,
          durationSeconds: 0,
          status: 'ACTIVE',
          acknowledged: false,
          message: `${severity === 'CRITICAL' ? 'CRITICAL EXCURSION' : 'Temperature Warning'}: ${temp.toFixed(1)}°C outside safe range [${device.minimumTemperature}°C - ${device.maximumTemperature}°C] on ${device.deviceName}`,
        };
        updatedAlerts.push(newAlert);
        triggeredSeverity = severity;

        newEvents.push({
          eventId: `EVT-EX-${now}`,
          deviceId: device.deviceId,
          deviceName: device.deviceName,
          eventType: 'EXCURSION_DETECTED',
          description: `Temperature excursion started: ${temp.toFixed(1)}°C on ${device.deviceName}`,
          severity,
          timestamp: now,
        });
      } else {
        // Existing excursion in progress - Deduplicate and Update Peak / Duration
        const existing = updatedAlerts[activeTempAlertIndex];
        const currentDuration = Math.round((now - existing.startTime) / 1000);
        
        let newPeak = existing.peakTemperature ?? temp;
        if (alertType.includes('HIGH') || existing.alertType.includes('HIGH')) {
          newPeak = Math.max(newPeak, temp);
        } else {
          newPeak = Math.min(newPeak, temp);
        }

        // Escalation: if upgraded from WARNING to CRITICAL, escalate severity
        let updatedSeverity = existing.severity;
        let updatedType = existing.alertType;
        if ((isCriticalHigh || isCriticalLow) && existing.severity !== 'CRITICAL') {
          updatedSeverity = 'CRITICAL';
          updatedType = isCriticalHigh ? 'CRITICAL_HIGH' : 'CRITICAL_LOW';
          triggeredSeverity = 'CRITICAL'; // Alert escalation audible cue
        }

        updatedAlerts[activeTempAlertIndex] = {
          ...existing,
          severity: updatedSeverity,
          alertType: updatedType,
          peakTemperature: Number(newPeak.toFixed(2)),
          durationSeconds: currentDuration,
          message: `${updatedSeverity === 'CRITICAL' ? 'CRITICAL EXCURSION' : 'Temperature Warning'}: Current ${temp.toFixed(1)}°C (Peak: ${newPeak.toFixed(1)}°C) on ${device.deviceName}`,
        };
      }
    } else {
      // Temperature is NORMAL (within 2°C - 8°C)
      if (activeTempAlertIndex !== -1) {
        // Temperature Excursion Recovered!
        const existing = updatedAlerts[activeTempAlertIndex];
        const durationSec = Math.round((now - existing.startTime) / 1000);

        updatedAlerts[activeTempAlertIndex] = {
          ...existing,
          status: 'RESOLVED',
          resolvedAt: now,
          durationSeconds: durationSec,
          message: `Recovered: Returned to normal range at ${temp.toFixed(1)}°C (Excursion lasted ${Math.round(durationSec / 60)}m ${durationSec % 60}s, Peak: ${existing.peakTemperature?.toFixed(1)}°C)`,
        };

        newEvents.push({
          eventId: `EVT-REC-${now}`,
          deviceId: device.deviceId,
          deviceName: device.deviceName,
          eventType: 'EXCURSION_RESOLVED',
          description: `Temperature recovered to ${temp.toFixed(1)}°C on ${device.deviceName}. Excursion duration: ${durationSec}s`,
          severity: 'INFO',
          timestamp: now,
        });
      }
    }

    return {
      deviceStatus,
      updatedAlerts,
      newEvents,
      triggeredSeverity,
    };
  }

  /**
   * Helper to acknowledge an alert. Note: Does NOT resolve the excursion.
   */
  public static acknowledgeAlert(
    alertId: string,
    alerts: ColdChainAlert[],
    user: string = 'Staff Nurse'
  ): { alerts: ColdChainAlert[]; acknowledgedAlert: ColdChainAlert | null } {
    const now = Date.now();
    let acknowledgedAlert: ColdChainAlert | null = null;

    const updated = alerts.map(a => {
      if (a.alertId === alertId && !a.acknowledged) {
        acknowledgedAlert = {
          ...a,
          acknowledged: true,
          acknowledgedAt: now,
          acknowledgedBy: user,
          status: a.status === 'RESOLVED' ? 'RESOLVED' : 'ACKNOWLEDGED',
        };
        return acknowledgedAlert;
      }
      return a;
    });

    return { alerts: updated, acknowledgedAlert };
  }
}
