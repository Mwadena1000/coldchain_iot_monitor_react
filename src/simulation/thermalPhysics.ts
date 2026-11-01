/**
 * Realistic Thermal Dynamics & Physical Refrigerator Model
 * Simulates heat exchange, compressor hysteresis, door open convection,
 * power loss drift, and sensor noise for WHO-standard vaccine refrigerators.
 */

import { Device, PowerStatus, SensorStatus } from '../types';

export interface ThermalStepResult {
  nextTemperature: number | null;
  compressorState: 'COOLING' | 'IDLE';
  batteryPercentage: number;
  powerStatus: PowerStatus;
}

export class ThermalPhysics {
  /**
   * Calculates the next temperature step given physical state variables.
   * @param device Current device snapshot
   * @param ambientTemp Ambient room temperature (default 28.0°C in rural clinics)
   * @param deltaSeconds Time elapsed since last sample (e.g. 5 seconds * speedMultiplier)
   */
  public static calculateNextStep(
    device: Device,
    ambientTemp: number,
    deltaSeconds: number
  ): ThermalStepResult {
    // 1. Handle Sensor Fault
    if (device.sensorStatus === 'FAULTY') {
      return {
        nextTemperature: null, // DS18B20 1-Wire bus error
        compressorState: device.compressorState,
        batteryPercentage: device.batteryPercentage,
        powerStatus: device.powerStatus,
      };
    }

    const currentTemp = device.currentTemperature ?? device.targetTemperature;
    let nextTemp = currentTemp;
    let compressorState = device.compressorState;
    let battery = device.batteryPercentage;
    let powerStatus = device.powerStatus;

    // 2. Power and Battery Management
    if (powerStatus === 'POWER_FAILURE' || powerStatus === 'BATTERY_BACKUP') {
      // Battery drains while running on backup (simulating ESP32 + GSM modem)
      const drainRatePerSecond = 0.02; // ~1.2% per minute
      battery = Math.max(0, Number((battery - drainRatePerSecond * deltaSeconds).toFixed(1)));
      
      if (battery <= 0) {
        powerStatus = 'POWER_FAILURE';
      }
    } else {
      // Recharging on mains AC
      if (battery < 100) {
        battery = Math.min(100, Number((battery + 0.1 * deltaSeconds).toFixed(1)));
      }
    }

    // 3. Thermal Dynamics
    // A. Door Open Convection (Massive heat influx)
    if (device.doorOpen) {
      // Warm ambient air convective mixing
      // In a 28°C room, door open causes rapid warming ~0.25°C - 0.5°C per 5 seconds
      const doorHeatTransferCoeff = 0.05; // per second
      const tempDelta = (ambientTemp - currentTemp) * (1 - Math.exp(-doorHeatTransferCoeff * deltaSeconds * 0.15));
      nextTemp += tempDelta;
      // Even if compressor runs, door open overpowers small 12V/solar compressor
      compressorState = 'COOLING';
    } 
    // B. Power Failure / No Compressor (Passive thermal loss to ambient)
    else if (powerStatus === 'POWER_FAILURE' || (powerStatus === 'BATTERY_BACKUP' && battery <= 0)) {
      compressorState = 'IDLE';
      // High-grade polyurethane insulation (WHO PQS standard)
      // Passive thermal drift towards room ambient: ~0.003 to 0.008 °C per second
      const insulationLeakRate = 0.0035;
      const driftDelta = (ambientTemp - currentTemp) * (1 - Math.exp(-insulationLeakRate * deltaSeconds));
      nextTemp += driftDelta;
    }
    // C. Normal Operation with Thermostat Hysteresis
    else {
      // Hysteresis deadband: target = 4.5°C. Compressor on at 5.5°C, off at 3.8°C
      const upperThreshold = device.targetTemperature + 0.8;
      const lowerThreshold = device.targetTemperature - 0.7;

      if (currentTemp >= upperThreshold) {
        compressorState = 'COOLING';
      } else if (currentTemp <= lowerThreshold) {
        compressorState = 'IDLE';
      }

      if (compressorState === 'COOLING') {
        // Active refrigeration cooling curve
        const coolingRate = 0.012; // °C reduction per second
        const coolingDelta = coolingRate * deltaSeconds;
        nextTemp -= coolingDelta;
      } else {
        // Natural heat leakage through cabinet walls while idle
        const idleLeakRate = 0.0018;
        const idleDrift = (ambientTemp - currentTemp) * (1 - Math.exp(-idleLeakRate * deltaSeconds));
        nextTemp += idleDrift;
      }

      // Small physical micro-fluctuation (sensor quantization & Brownian noise +-0.04°C)
      const thermalMicroNoise = (Math.random() - 0.5) * 0.06;
      nextTemp += thermalMicroNoise;
    }

    // Clamp to realistic physical range (-20°C to +45°C) and round to 2 decimals
    const roundedTemp = Number(Math.max(-20, Math.min(45, nextTemp)).toFixed(2));

    return {
      nextTemperature: roundedTemp,
      compressorState,
      batteryPercentage: battery,
      powerStatus,
    };
  }
}
