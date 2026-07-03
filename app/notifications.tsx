import { Bell } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/i18n/LanguageProvider";
import {
  NotificationDocument,
  getFirebaseErrorDetails,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  markNotificationAsRead,
  subscribeToNotifications,
} from "@/services/firebase";

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const [notifications, setNotifications] = useState<NotificationDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setNotifications([
        {
          id: "mock-notification",
          userId: "mock-user",
          title: t("notifications.demoTitle"),
          body: t("notifications.demoBody"),
          type: "system",
          read: false,
        },
      ]);
      setIsLoading(false);
      return;
    }

    try {
      return subscribeToNotifications(
        (nextNotifications) => {
          setNotifications(nextNotifications);
          setIsLoading(false);
        },
        (error) => {
          console.error("[Notifications] subscription failed", getFirebaseErrorDetails(error));
          setMessage(t("errors.generic"));
          setIsLoading(false);
        },
      );
    } catch (error) {
      console.error("[Notifications] load failed", getFirebaseErrorDetails(error));
      setMessage(t("errors.generic"));
      setIsLoading(false);
      return undefined;
    }
  }, [t]);

  const handleMarkRead = async (notificationId: string) => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setNotifications((currentNotifications) =>
        currentNotifications.map((notification) =>
          notification.id === notificationId ? { ...notification, read: true } : notification,
        ),
      );
      return;
    }

    try {
      await markNotificationAsRead(notificationId);
    } catch (error) {
      console.error("[Notifications] mark read failed", getFirebaseErrorDetails(error));
      setMessage(t("errors.generic"));
    }
  };

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-5 px-6 py-6">
      <View className="rounded-[30px] border border-emerald-100 bg-white p-6 shadow-premium">
        <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
          {t("notifications.overline")}
        </Text>
        <Text className={`mt-2 text-3xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
          {t("notifications.title")}
        </Text>
      </View>

      {message ? (
        <Text className={`rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-600 ${isRtl ? "text-right" : "text-left"}`}>
          {message}
        </Text>
      ) : null}

      {isLoading ? <ActivityIndicator color="#047857" /> : null}

      {!isLoading && !notifications.length ? (
        <Text className="rounded-[26px] border border-emerald-100 bg-white p-5 text-center font-bold text-muted shadow-premium">
          {t("notifications.empty")}
        </Text>
      ) : null}

      {notifications.map((notification) => (
        <View
          className={`rounded-[26px] border p-5 shadow-premium ${
            notification.read ? "border-emerald-100 bg-white" : "border-amber-200 bg-amber-50"
          }`}
          key={notification.id}
        >
          <View className={`items-start gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            <View className="h-11 w-11 items-center justify-center rounded-full bg-indigo-50">
              <Bell color="#4F46E5" size={20} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                {notification.title}
              </Text>
              <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                {notification.body}
              </Text>
              {!notification.read ? (
                <Pressable
                  accessibilityRole="button"
                  className="mt-3 self-start rounded-2xl bg-emerald-900 px-4 py-2"
                  onPress={() => handleMarkRead(notification.id)}
                >
                  <Text className="text-xs font-black text-white">{t("notifications.markRead")}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
