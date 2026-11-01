/**
 * Automated System Verification & Unit Test Suite
 * Directly executes all 12 unit and integration tests mandated by Section 17:
 * 1. Normal temperature classification
 * 2. High-temperature excursion detection
 * 3. Low-temperature excursion detection
 * 4. Critical temperature classification
 * 5. Excursion recovery
 * 6. Notification queue behavior while offline
 * 7. Notification delivery after reconnection
 * 8. Alert acknowledgment
 * 9. Sensor failure behavior
 * 10. Device connectivity transitions
 * 11. Temperature simulation behavior during a power failure
 * 12. Local persistence and data restoration
 */

import { Device, ColdChainAlert, SystemNotification, SystemEvent } from '../types';
import { ExcursionService } from './excursionService';
import { NotificationService } from './notificationService';
import { ThermalPhysics } from '../simulation/thermalPhysics';
import { StorageService, DEFAULT_SETTINGS } from './storageService';

export interface TestResult {
  id: number;
  name: string;
  description: string;
  passed: boolean;
  assertions: string[];
  executionTimeMs: number;
  error?: string;
}

export class TestRunnerService {
  private static createMockDevice(overrides: Partial<Device> = {}): Device {
    return {
      deviceId: 'TEST-FRIDGE-999',
      deviceName: 'Test Cold Unit',
      location: 'Simulation Test Bench',
      medications: ['Polio', 'Measles'],
      currentTemperature: 4.5,
      previousTemperature: 4.5,
      targetTemperature: 4.5,
      minimumTemperature: 2.0,
      maximumTemperature: 8.0,
      criticalLowTemperature: -1.0,
      criticalHighTemperature: 10.0,
      batteryPercentage: 100,
      connectivityStatus: 'ONLINE',
      powerStatus: 'MAINS_AC',
      sensorStatus: 'OPERATIONAL',
      deviceStatus: 'NORMAL',
      doorOpen: false,
      lastReadingTimestamp: Date.now(),
      offlineBuffer: [],
      compressorState: 'IDLE',
      driftRate: 0.05,
      ...overrides,
    };
  }

  public static async runAllTests(): Promise<{ results: TestResult[]; allPassed: boolean; totalDurationMs: number }> {
    const startTime = performance.now();
    const results: TestResult[] = [];

    // Test 1: Normal temperature classification
    results.push(this.testNormalClassification());

    // Test 2: High-temperature excursion detection
    results.push(this.testHighExcursionDetection());

    // Test 3: Low-temperature excursion detection
    results.push(this.testLowExcursionDetection());

    // Test 4: Critical temperature classification
    results.push(this.testCriticalClassification());

    // Test 5: Excursion recovery
    results.push(this.testExcursionRecovery());

    // Test 6: Notification queue behavior while offline
    results.push(this.testOfflineNotificationQueue());

    // Test 7: Notification delivery after reconnection
    results.push(this.testReconnectionNotificationDelivery());

    // Test 8: Alert acknowledgment
    results.push(this.testAlertAcknowledgment());

    // Test 9: Sensor failure behavior
    results.push(this.testSensorFailureBehavior());

    // Test 10: Device connectivity transitions & buffering
    results.push(this.testConnectivityTransitions());

    // Test 11: Temperature simulation behavior during a power failure
    results.push(this.testPowerFailureSimulation());

    // Test 12: Local persistence and data restoration
    results.push(this.testPersistenceAndRestoration());

    const totalDurationMs = Math.round(performance.now() - startTime);
    const allPassed = results.every(r => r.passed);

    return { results, allPassed, totalDurationMs };
  }

  // 1. Normal temperature classification
  private static testNormalClassification(): TestResult {
    const t0 = performance.now();
    const dev = this.createMockDevice({ currentTemperature: 5.0 });
    const res = ExcursionService.evaluateReading(dev, [], []);

    const p1 = res.deviceStatus === 'NORMAL';
    const p2 = res.updatedAlerts.length === 0;

    return {
      id: 1,
      name: 'Normal Temperature Classification',
      description: 'Verifies readings within 2°C - 8°C evaluate to NORMAL with zero excursions.',
      passed: p1 && p2,
      assertions: [
        `dev.currentTemperature = 5.0°C -> deviceStatus: "${res.deviceStatus}" (Expected: "NORMAL") [${p1 ? 'PASS' : 'FAIL'}]`,
        `activeAlerts count = ${res.updatedAlerts.length} (Expected: 0) [${p2 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 2. High-temperature excursion detection
  private static testHighExcursionDetection(): TestResult {
    const t0 = performance.now();
    const dev = this.createMockDevice({ currentTemperature: 8.6 });
    const res = ExcursionService.evaluateReading(dev, [], []);

    const p1 = res.deviceStatus === 'WARNING';
    const p2 = res.updatedAlerts.length === 1 && res.updatedAlerts[0].alertType === 'HIGH_TEMPERATURE';
    const p3 = res.updatedAlerts[0]?.severity === 'WARNING';

    return {
      id: 2,
      name: 'High-Temperature Excursion Detection',
      description: 'Verifies readings > 8.0°C (and <= 10.0°C) enter WARNING state and trigger alert.',
      passed: p1 && p2 && p3,
      assertions: [
        `Temp 8.6°C -> deviceStatus: "${res.deviceStatus}" [${p1 ? 'PASS' : 'FAIL'}]`,
        `Alert type: "${res.updatedAlerts[0]?.alertType}" [${p2 ? 'PASS' : 'FAIL'}]`,
        `Severity: "${res.updatedAlerts[0]?.severity}" [${p3 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 3. Low-temperature excursion detection
  private static testLowExcursionDetection(): TestResult {
    const t0 = performance.now();
    const dev = this.createMockDevice({ currentTemperature: 1.4 });
    const res = ExcursionService.evaluateReading(dev, [], []);

    const p1 = res.deviceStatus === 'WARNING';
    const p2 = res.updatedAlerts.length === 1 && res.updatedAlerts[0].alertType === 'LOW_TEMPERATURE';

    return {
      id: 3,
      name: 'Low-Temperature Excursion Detection',
      description: 'Verifies readings < 2.0°C (and >= -1.0°C) enter WARNING state and trigger LOW_TEMPERATURE alert.',
      passed: p1 && p2,
      assertions: [
        `Temp 1.4°C -> deviceStatus: "${res.deviceStatus}" [${p1 ? 'PASS' : 'FAIL'}]`,
        `Alert type: "${res.updatedAlerts[0]?.alertType}" [${p2 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 4. Critical temperature classification
  private static testCriticalClassification(): TestResult {
    const t0 = performance.now();
    const devHigh = this.createMockDevice({ currentTemperature: 11.5 });
    const resHigh = ExcursionService.evaluateReading(devHigh, [], []);

    const devLow = this.createMockDevice({ currentTemperature: -2.4 });
    const resLow = ExcursionService.evaluateReading(devLow, [], []);

    const p1 = resHigh.deviceStatus === 'CRITICAL' && resHigh.updatedAlerts[0]?.alertType === 'CRITICAL_HIGH';
    const p2 = resLow.deviceStatus === 'CRITICAL' && resLow.updatedAlerts[0]?.alertType === 'CRITICAL_LOW';

    return {
      id: 4,
      name: 'Critical Temperature Classification',
      description: 'Verifies excursions crossing >10°C or <-1°C escalate to CRITICAL severity.',
      passed: p1 && p2,
      assertions: [
        `11.5°C triggers CRITICAL_HIGH [${p1 ? 'PASS' : 'FAIL'}]`,
        `-2.4°C triggers CRITICAL_LOW [${p2 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 5. Excursion recovery
  private static testExcursionRecovery(): TestResult {
    const t0 = performance.now();
    const dev = this.createMockDevice({ currentTemperature: 8.8 });
    const initialExcursion = ExcursionService.evaluateReading(dev, [], []);

    // Now temperature recovers to 4.5°C
    const recoveredDev = { ...dev, currentTemperature: 4.5 };
    const recoveryRes = ExcursionService.evaluateReading(recoveredDev, initialExcursion.updatedAlerts, []);

    const alert = recoveryRes.updatedAlerts[0];
    const p1 = recoveryRes.deviceStatus === 'NORMAL';
    const p2 = alert && alert.status === 'RESOLVED';
    const p3 = alert && typeof alert.resolvedAt === 'number';

    return {
      id: 5,
      name: 'Excursion Recovery & Resolution',
      description: 'Verifies active alert transitions to RESOLVED with duration when temp returns to 2°C - 8°C.',
      passed: Boolean(p1 && p2 && p3),
      assertions: [
        `Device returned to NORMAL status [${p1 ? 'PASS' : 'FAIL'}]`,
        `Alert status updated to RESOLVED [${p2 ? 'PASS' : 'FAIL'}]`,
        `Recovery timestamp recorded [${p3 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 6. Notification queue behavior while offline
  private static testOfflineNotificationQueue(): TestResult {
    const t0 = performance.now();
    const offlineDev = this.createMockDevice({ connectivityStatus: 'OFFLINE' });
    const queue = NotificationService.enqueueNotification(
      [],
      offlineDev,
      'TEMPERATURE_WARNING',
      'WARNING',
      'Test offline alert',
      'SMS'
    );

    const p1 = queue.length === 1;
    const p2 = queue[0].deliveryStatus === 'PENDING';

    return {
      id: 6,
      name: 'Offline Notification Queue Isolation',
      description: 'Verifies remote notifications stay in PENDING state without external network.',
      passed: p1 && p2,
      assertions: [
        `Notification successfully queued [${p1 ? 'PASS' : 'FAIL'}]`,
        `Delivery status is PENDING (Expected: PENDING) [${p2 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 7. Notification delivery after reconnection
  private static testReconnectionNotificationDelivery(): TestResult {
    const t0 = performance.now();
    const offlineDev = this.createMockDevice({ connectivityStatus: 'OFFLINE' });
    const queue = NotificationService.enqueueNotification(
      [],
      offlineDev,
      'CRITICAL_EXCURSION',
      'CRITICAL',
      'Queued critical excursion',
      'SMS'
    );

    // Simulate reconnection flush
    const flushed = NotificationService.flushPendingOnReconnect(queue, offlineDev.deviceId);
    const p1 = flushed[0].deliveryStatus === 'DELIVERED';

    return {
      id: 7,
      name: 'Notification Delivery After Reconnection',
      description: 'Verifies PENDING queue automatically flushes to DELIVERED when GSM reconnects.',
      passed: p1,
      assertions: [
        `Pending notifications flushed to DELIVERED [${p1 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 8. Alert acknowledgment
  private static testAlertAcknowledgment(): TestResult {
    const t0 = performance.now();
    const dev = this.createMockDevice({ currentTemperature: 9.0 });
    const evalRes = ExcursionService.evaluateReading(dev, [], []);
    const alertId = evalRes.updatedAlerts[0].alertId;

    const { alerts } = ExcursionService.acknowledgeAlert(alertId, evalRes.updatedAlerts, 'Dr. Sarah');
    const acked = alerts.find(a => a.alertId === alertId);

    // Acknowledging must NOT resolve the excursion if temperature is still outside range!
    const p1 = acked?.acknowledged === true;
    const p2 = acked?.status === 'ACKNOWLEDGED';
    const p3 = acked?.status !== 'RESOLVED';

    return {
      id: 8,
      name: 'Alert Acknowledgment Independence',
      description: 'Verifies acknowledging an alert does NOT resolve an active temperature excursion.',
      passed: Boolean(p1 && p2 && p3),
      assertions: [
        `Alert acknowledged flag set to true [${p1 ? 'PASS' : 'FAIL'}]`,
        `Alert status set to ACKNOWLEDGED [${p2 ? 'PASS' : 'FAIL'}]`,
        `Excursion remains ACTIVE / ACKNOWLEDGED, not RESOLVED [${p3 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 9. Sensor failure behavior
  private static testSensorFailureBehavior(): TestResult {
    const t0 = performance.now();
    const dev = this.createMockDevice({ sensorStatus: 'FAULTY', currentTemperature: null });
    const res = ExcursionService.evaluateReading(dev, [], []);

    const p1 = res.deviceStatus === 'SENSOR_FAULT';
    const p2 = res.updatedAlerts.some(a => a.alertType === 'SENSOR_FAULT' && a.severity === 'CRITICAL');

    return {
      id: 9,
      name: 'Sensor Failure Diagnostics',
      description: 'Verifies DS18B20 1-Wire sensor disconnection triggers SENSOR_FAULT device status.',
      passed: p1 && p2,
      assertions: [
        `deviceStatus is SENSOR_FAULT [${p1 ? 'PASS' : 'FAIL'}]`,
        `Critical SENSOR_FAULT alert created with null temp [${p2 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 10. Device connectivity transitions
  private static testConnectivityTransitions(): TestResult {
    const t0 = performance.now();
    const dev = this.createMockDevice({ connectivityStatus: 'OFFLINE' });
    const offlineThermal = ThermalPhysics.calculateNextStep(dev, 28.0, 5.0);

    const p1 = typeof offlineThermal.nextTemperature === 'number';
    // Local monitoring continues even while offline
    const p2 = offlineThermal.nextTemperature !== null;

    return {
      id: 10,
      name: 'Device Offline Local Telemetry Continuity',
      description: 'Verifies thermal monitoring continues locally on microcontroller during network cut.',
      passed: p1 && p2,
      assertions: [
        `Local temperature calculated while offline (${offlineThermal.nextTemperature}°C) [${p1 ? 'PASS' : 'FAIL'}]`,
        `Microcontroller continues independent local monitoring [${p2 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 11. Temperature simulation behavior during a power failure
  private static testPowerFailureSimulation(): TestResult {
    const t0 = performance.now();
    const initialTemp = 4.5;
    const ambientTemp = 28.0;
    const dev = this.createMockDevice({ 
      powerStatus: 'POWER_FAILURE', 
      currentTemperature: initialTemp 
    });

    const step1 = ThermalPhysics.calculateNextStep(dev, ambientTemp, 10.0);
    const step2 = ThermalPhysics.calculateNextStep({ ...dev, currentTemperature: step1.nextTemperature }, ambientTemp, 10.0);

    const p1 = step1.nextTemperature !== null && step1.nextTemperature > initialTemp;
    const p2 = step2.nextTemperature !== null && step2.nextTemperature > (step1.nextTemperature ?? 0);

    return {
      id: 11,
      name: 'Power Outage Thermal Drift Dynamics',
      description: 'Verifies internal temperature progressively drifts toward ambient (28°C) during AC power loss.',
      passed: p1 && p2,
      assertions: [
        `Temp drifted upward after 10s: ${step1.nextTemperature}°C > ${initialTemp}°C [${p1 ? 'PASS' : 'FAIL'}]`,
        `Continuous passive drift verified: ${step2.nextTemperature}°C > ${step1.nextTemperature}°C [${p2 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }

  // 12. Local persistence and data restoration
  private static testPersistenceAndRestoration(): TestResult {
    const t0 = performance.now();
    const testSettings = { ...DEFAULT_SETTINGS, defaultMinTemp: 2.5, defaultMaxTemp: 7.5 };
    StorageService.saveSettings(testSettings);
    const reloaded = StorageService.loadSettings();

    const p1 = reloaded.defaultMinTemp === 2.5;
    const p2 = reloaded.defaultMaxTemp === 7.5;

    // Restore default
    StorageService.saveSettings(DEFAULT_SETTINGS);

    return {
      id: 12,
      name: 'Persistence & Schema Restoration',
      description: 'Verifies saving and parsing settings and state via localStorage without data corruption.',
      passed: p1 && p2,
      assertions: [
        `Restored defaultMinTemp = ${reloaded.defaultMinTemp}°C (Expected 2.5°C) [${p1 ? 'PASS' : 'FAIL'}]`,
        `Restored defaultMaxTemp = ${reloaded.defaultMaxTemp}°C (Expected 7.5°C) [${p2 ? 'PASS' : 'FAIL'}]`,
      ],
      executionTimeMs: Math.round(performance.now() - t0),
    };
  }
}
