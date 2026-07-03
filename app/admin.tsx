import { Database, RefreshCcw, ShieldCheck } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/i18n/LanguageProvider";
import {
  getAdminCollectionCounts,
  getFirebaseErrorDetails,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  seedDemoData,
} from "@/services/firebase";

type Counts = {
  bookings: number;
  passengerRequests: number;
  reports: number;
  rides: number;
  users: number;
};

export default function AdminScreen() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const [counts, setCounts] = useState<Counts | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadCounts = async () => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setCounts({ users: 8, rides: 4, bookings: 0, passengerRequests: 4, reports: 0 });
      return;
    }

    try {
      setCounts(await getAdminCollectionCounts());
    } catch (error) {
      console.error("[Admin] count failed", getFirebaseErrorDetails(error));
      setMessage(t("errors.generic"));
    }
  };

  useEffect(() => {
    loadCounts();
  }, []);

  const handleSeed = async () => {
    setIsBusy(true);
    setMessage(null);

    try {
      if (!isFirebaseConfigured || isFirebaseMockConfig) {
        setCounts({ users: 8, rides: 4, bookings: 0, passengerRequests: 4, reports: 0 });
      } else {
        await seedDemoData();
        await loadCounts();
      }
      setMessage(t("admin.seedComplete"));
    } catch (error) {
      console.error("[Admin] seed failed", getFirebaseErrorDetails(error));
      setMessage(t("errors.generic"));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-5 px-6 py-6">
      <View className="rounded-[30px] border border-emerald-100 bg-white p-6 shadow-premium">
        <View className={`items-center gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          <View className="h-14 w-14 items-center justify-center rounded-full bg-emerald-900">
            <ShieldCheck color="#FFFFFF" size={25} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
              {t("admin.overline")}
            </Text>
            <Text className={`mt-1 text-3xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("admin.title")}
            </Text>
          </View>
        </View>
      </View>

      {message ? (
        <Text className={`rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-600 ${isRtl ? "text-right" : "text-left"}`}>
          {message}
        </Text>
      ) : null}

      <View className="gap-3">
        {(["users", "rides", "passengerRequests", "bookings", "reports"] as const).map((key) => (
          <View className="rounded-[24px] border border-emerald-100 bg-white p-5 shadow-premium" key={key}>
            <View className={`items-center justify-between ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              <View className={`items-center gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                <Database color="#4F46E5" size={20} />
                <Text className="font-black text-emerald-900">{t(`admin.${key}`)}</Text>
              </View>
              <Text className="text-2xl font-black text-indigo-600">{counts?.[key] ?? 0}</Text>
            </View>
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        className="h-16 items-center justify-center rounded-3xl bg-emerald-900 px-5 shadow-premium"
        disabled={isBusy}
        onPress={handleSeed}
      >
        <View className={`items-center gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          {isBusy ? <ActivityIndicator color="#FFFFFF" /> : <RefreshCcw color="#FFFFFF" size={20} />}
          <Text className="text-lg font-black text-white">{t("admin.seed")}</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}
