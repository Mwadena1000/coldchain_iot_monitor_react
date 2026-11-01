# SMART MEDICATION COLD-CHAIN MONITOR: FLUTTER & DART ARCHITECTURAL REFERENCE

This document outlines the 1:1 Dart & Flutter architectural mapping corresponding to the cold-chain IoT simulation engine and dashboard.

---

## 1. DART DATA MODELS

### `lib/data/models/device.dart`
```dart
enum DeviceStatus { normal, warning, critical, offline, sensorFault }
enum ConnectivityStatus { online, offline }
enum PowerStatus { mainsAc, batteryBackup, powerFailure }
enum SensorStatus { operational, faulty }

class Device {
  final String deviceId;
  final String deviceName;
  final String location;
  final List<String> medications;
  final double? currentTemperature;
  final double? previousTemperature;
  final double targetTemperature;
  final double minimumTemperature;
  final double maximumTemperature;
  final double criticalLowTemperature;
  final double criticalHighTemperature;
  final double batteryPercentage;
  final ConnectivityStatus connectivityStatus;
  final PowerStatus powerStatus;
  final SensorStatus sensorStatus;
  final DeviceStatus deviceStatus;
  final bool doorOpen;
  final DateTime lastReadingTimestamp;
  final List<TemperatureReading> offlineBuffer;

  const Device({
    required this.deviceId,
    required this.deviceName,
    required this.location,
    required this.medications,
    this.currentTemperature,
    this.previousTemperature,
    this.targetTemperature = 4.5,
    this.minimumTemperature = 2.0,
    this.maximumTemperature = 8.0,
    this.criticalLowTemperature = -1.0,
    this.criticalHighTemperature = 10.0,
    this.batteryPercentage = 100.0,
    this.connectivityStatus = ConnectivityStatus.online,
    this.powerStatus = PowerStatus.mainsAc,
    this.sensorStatus = SensorStatus.operational,
    this.deviceStatus = DeviceStatus.normal,
    this.doorOpen = false,
    required this.lastReadingTimestamp,
    this.offlineBuffer = const [],
  });

  Device copyWith({
    double? currentTemperature,
    double? previousTemperature,
    DeviceStatus? deviceStatus,
    ConnectivityStatus? connectivityStatus,
    PowerStatus? powerStatus,
    SensorStatus? sensorStatus,
    bool? doorOpen,
    double? batteryPercentage,
    DateTime? lastReadingTimestamp,
    List<TemperatureReading>? offlineBuffer,
  }) {
    return Device(
      deviceId: deviceId,
      deviceName: deviceName,
      location: location,
      medications: medications,
      currentTemperature: currentTemperature ?? this.currentTemperature,
      previousTemperature: previousTemperature ?? this.previousTemperature,
      targetTemperature: targetTemperature,
      minimumTemperature: minimumTemperature,
      maximumTemperature: maximumTemperature,
      criticalLowTemperature: criticalLowTemperature,
      criticalHighTemperature: criticalHighTemperature,
      batteryPercentage: batteryPercentage ?? this.batteryPercentage,
      connectivityStatus: connectivityStatus ?? this.connectivityStatus,
      powerStatus: powerStatus ?? this.powerStatus,
      sensorStatus: sensorStatus ?? this.sensorStatus,
      deviceStatus: deviceStatus ?? this.deviceStatus,
      doorOpen: doorOpen ?? this.doorOpen,
      lastReadingTimestamp: lastReadingTimestamp ?? this.lastReadingTimestamp,
      offlineBuffer: offlineBuffer ?? this.offlineBuffer,
    );
  }
}
```

---

## 2. THERMAL SIMULATION ENGINE

### `lib/simulation/simulation_engine.dart`
```dart
import 'dart:async';
import 'dart:math';

class SimulationEngine {
  Timer? _ticker;
  Duration _samplingInterval = const Duration(seconds: 5);
  int _speedMultiplier = 1;
  bool _isRunning = false;

  void start({required Function() onStep}) {
    _isRunning = true;
    _schedule(onStep);
  }

  void pause() {
    _isRunning = false;
    _ticker?.cancel();
  }

  void _schedule(Function() onStep) {
    if (!_isRunning) return;
    final effectiveMs = (_samplingInterval.inMilliseconds / _speedMultiplier).clamp(250, 60000).toInt();
    _ticker = Timer(Duration(milliseconds: effectiveMs), () {
      onStep();
      _schedule(onStep);
    });
  }
}
```

---

## 3. TEMPERATURE EXCURSION CLASSIFICATION & ALERTS

### `lib/domain/services/temperature_monitoring_service.dart`
```dart
class TemperatureMonitoringService {
  static DeviceStatus classifyTemperature(double? temp, Device device) {
    if (device.sensorStatus == SensorStatus.faulty || temp == null) {
      return DeviceStatus.sensorFault;
    }
    if (temp > device.criticalHighTemperature || temp < device.criticalLowTemperature) {
      return DeviceStatus.critical;
    }
    if (temp > device.maximumTemperature || temp < device.minimumTemperature) {
      return DeviceStatus.warning;
    }
    return DeviceStatus.normal;
  }
}
```

---

## 4. PHYSICAL ESP32 HARDWARE CONNECTOR
The application is architected so that `SimulationEngine.onStep` can be swapped with a real MQTT / WebSocket client subscribing to:
`coldchain/telemetry/FRIDGE-001`
where an ESP32 node sends the JSON payload documented in the dashboard.
