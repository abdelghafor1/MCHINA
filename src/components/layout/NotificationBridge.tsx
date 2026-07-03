import { useEffect, useRef } from "react";

import {
  NotificationDocument,
  getFirebaseErrorDetails,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  subscribeToNotifications,
} from "@/services/firebase";
import { initializePhoneNotifications, presentPhoneNotification } from "@/services/phoneNotifications";

export function NotificationBridge() {
  const knownNotificationIds = useRef(new Set<string>());
  const isPrimed = useRef(false);

  useEffect(() => {
    initializePhoneNotifications().catch((error) => {
      console.warn("[Phone notifications] permission setup failed", getFirebaseErrorDetails(error));
    });
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      return undefined;
    }

    return subscribeToNotifications(
      (notifications: NotificationDocument[]) => {
        const unreadNotifications = notifications.filter((notification) => !notification.read);

        if (!isPrimed.current) {
          unreadNotifications.forEach((notification) => {
            knownNotificationIds.current.add(notification.id);
          });
          isPrimed.current = true;
          return;
        }

        unreadNotifications.forEach((notification) => {
          if (knownNotificationIds.current.has(notification.id)) {
            return;
          }

          knownNotificationIds.current.add(notification.id);
          presentPhoneNotification(notification).catch((error) => {
            console.warn("[Phone notifications] present failed", getFirebaseErrorDetails(error));
          });
        });
      },
      (error) => {
        console.warn("[Phone notifications] subscription failed", getFirebaseErrorDetails(error));
      },
    );
  }, []);

  return null;
}
