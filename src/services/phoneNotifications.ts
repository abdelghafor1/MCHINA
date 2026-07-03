import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { NotificationDocument } from "@/services/firebase";

const MCHIINA_NOTIFICATION_CHANNEL_ID = "mchiina-updates";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function initializePhoneNotifications() {
  if (Platform.OS === "web") {
    return false;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(MCHIINA_NOTIFICATION_CHANNEL_ID, {
      description: "Booking, chat, ride and safety updates from Mchiina.",
      importance: Notifications.AndroidImportance.MAX,
      lightColor: "#4F46E5",
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      name: "Mchiina Updates",
      sound: "default",
      vibrationPattern: [0, 250, 160, 250],
    });
  }

  const currentPermissions = await Notifications.getPermissionsAsync();
  const finalPermissions = currentPermissions.granted
    ? currentPermissions
    : await Notifications.requestPermissionsAsync();

  return finalPermissions.granted;
}

export async function presentPhoneNotification(notification: NotificationDocument) {
  if (Platform.OS === "web" || notification.read) {
    return;
  }

  const hasPermission = await initializePhoneNotifications();

  if (!hasPermission) {
    return;
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      body: notification.body,
      data: {
        notificationId: notification.id,
        type: notification.type,
      },
      sound: "default",
      title: notification.title || "Mchiina",
    },
    trigger: Platform.OS === "android" ? { channelId: MCHIINA_NOTIFICATION_CHANNEL_ID } : null,
  });
}
