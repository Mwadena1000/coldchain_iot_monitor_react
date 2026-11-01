/**
 * Notification Queue & Delivery Simulation Service
 * Simulates cellular GSM/SMS, Cloud Push, and local buzzer alerts.
 * Features:
 * - Queueing mechanism with simulated network transmission latency (1.5s)
 * - Offline isolation: holds remote notifications as PENDING while offline
 * - Automatic queue flush upon connectivity restoration
 * - Deduplication for active alerts
 */

import { SystemNotification, AlertSeverity, NotificationDeliveryStatus, Device } from '../types';

export class NotificationService {
  private static pendingTimers: Map<string, any> = new Map();

  /**
   * Enqueues a notification. If device is offline, keeps as PENDING.
   * If online, simulates network transmission delay before marking DELIVERED.
   */
  public static enqueueNotification(
    notifications: SystemNotification[],
    device: Device,
    notificationType: SystemNotification['notificationType'],
    severity: AlertSeverity,
    message: string,
    channel: 'SMS' | 'PUSH' | 'LOCAL_BUZZER' = 'SMS',
    delayMs: number = 1500,
    onStatusChange?: (updated: SystemNotification[]) => void
  ): SystemNotification[] {
    const now = Date.now();
    const id = `NOTIF-${now}-${Math.random().toString(36).substr(2, 4)}`;

    // Deduplication check: do not enqueue exact same message within 30 seconds
    const recentDuplicate = notifications.find(
      n => n.deviceId === device.deviceId &&
           n.notificationType === notificationType &&
           now - n.timestamp < 30000 &&
           n.deliveryStatus !== 'FAILED'
    );
    if (recentDuplicate) {
      return notifications;
    }

    const isOffline = device.connectivityStatus === 'OFFLINE';
    const initialStatus: NotificationDeliveryStatus = isOffline ? 'PENDING' : 'PENDING';

    const newNotification: SystemNotification = {
      notificationId: id,
      deviceId: device.deviceId,
      notificationType,
      severity,
      message,
      timestamp: now,
      deliveryStatus: initialStatus,
      acknowledged: false,
      channel,
    };

    const updated = [newNotification, ...notifications].slice(0, 100);

    // If online, simulate the delivery dispatch over GSM/Cloud
    if (!isOffline && channel !== 'LOCAL_BUZZER') {
      const timer = setTimeout(() => {
        this.pendingTimers.delete(id);
        const currentNotifs = [...updated];
        const targetIdx = currentNotifs.findIndex(n => n.notificationId === id);
        if (targetIdx !== -1) {
          currentNotifs[targetIdx] = {
            ...currentNotifs[targetIdx],
            deliveryStatus: 'DELIVERED',
          };
          if (onStatusChange) {
            onStatusChange(currentNotifs);
          }
        }
      }, delayMs);
      this.pendingTimers.set(id, timer);
    } else if (!isOffline && channel === 'LOCAL_BUZZER') {
      // Local buzzer is instantaneous
      newNotification.deliveryStatus = 'DELIVERED';
    }

    return updated;
  }

  /**
   * Flushes all PENDING notifications for a reconnected device.
   */
  public static flushPendingOnReconnect(
    notifications: SystemNotification[],
    deviceId: string,
    onStatusChange?: (updated: SystemNotification[]) => void
  ): SystemNotification[] {
    let hasChanges = false;
    const updated = notifications.map(notif => {
      if (notif.deviceId === deviceId && notif.deliveryStatus === 'PENDING') {
        hasChanges = true;
        return {
          ...notif,
          deliveryStatus: 'DELIVERED' as NotificationDeliveryStatus,
        };
      }
      return notif;
    });

    if (hasChanges && onStatusChange) {
      setTimeout(() => onStatusChange(updated), 400);
    }

    return updated;
  }

  /**
   * Acknowledges a notification.
   */
  public static acknowledgeNotification(
    notifications: SystemNotification[],
    notificationId: string
  ): SystemNotification[] {
    return notifications.map(n => 
      n.notificationId === notificationId ? { ...n, acknowledged: true } : n
    );
  }

  public static clearTimers(): void {
    this.pendingTimers.forEach(t => clearTimeout(t));
    this.pendingTimers.clear();
  }
}
