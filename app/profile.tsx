import { Bell, Briefcase, CarFront, ShieldCheck, Star, UserRound } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/i18n/LanguageProvider";
import {
  UserProfile,
  getCurrentUserProfile,
  getFirebaseErrorDetails,
  isFirebaseConfigured,
  isFirebaseMockConfig,
} from "@/services/firebase";
import { router } from "expo-router";

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const trustSignals = [
    { isReady: true, label: t("profile.googleVerified", { defaultValue: "Google account" }) },
    { isReady: Boolean(profile?.phoneNumber || profile?.phoneMasked), label: t("profile.phoneVerified", { defaultValue: "Phone verified" }) },
    { isReady: Boolean(profile?.fullName && profile?.profession), label: t("profile.profileComplete", { defaultValue: "Profile complete" }) },
  ];
  const trustScore = trustSignals.filter((signal) => signal.isReady).length;

  useEffect(() => {
    const loadProfile = async () => {
      if (!isFirebaseConfigured || isFirebaseMockConfig) {
        setProfile({
          id: "mock-profile",
          fullName: "Mchiina Tester",
          preferredLanguage: "fr",
          role: "passenger",
          phoneNumber: null,
          phoneMasked: null,
          profession: "Student",
          photoURL: null,
          isVerified: true,
          rating: 4.8,
          totalRides: 4,
        });
        setIsLoading(false);
        return;
      }

      try {
        setProfile(await getCurrentUserProfile());
      } catch (error) {
        console.error("[Profile] load failed", getFirebaseErrorDetails(error));
        setMessage(t("errors.generic"));
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [t]);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#047857" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-5 px-6 py-6">
      <View className="rounded-[30px] border border-emerald-100 bg-white p-6 shadow-premium">
        <View className={`items-center gap-4 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          <View className="h-20 w-20 items-center justify-center rounded-full bg-emerald-900">
            <UserRound color="#FFFFFF" size={34} strokeWidth={2.6} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className={`text-2xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {profile?.fullName ?? t("profile.missing")}
            </Text>
            <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
              {profile?.role === "driver" ? t("onboarding.driver") : t("onboarding.passenger")}
            </Text>
          </View>
        </View>

        {message ? (
          <Text className={`mt-5 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-600 ${isRtl ? "text-right" : "text-left"}`}>
            {message}
          </Text>
        ) : null}
      </View>

      <View className="gap-3">
        <View className={`rounded-[26px] border border-emerald-100 bg-white p-5 shadow-premium ${isRtl ? "items-end" : "items-start"}`}>
          <ShieldCheck color="#047857" size={22} />
          <Text className="mt-3 text-sm font-black uppercase text-indigo-600">
            {t("profile.trustScore", { defaultValue: "Trust score" })}
          </Text>
          <Text className="mt-1 text-lg font-black text-emerald-900">{trustScore}/3</Text>
          <View className={`mt-4 flex-wrap gap-2 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            {trustSignals.map((signal) => (
              <Text
                className={`rounded-full px-3 py-2 text-xs font-black ${
                  signal.isReady ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-700"
                }`}
                key={signal.label}
              >
                {signal.label}
              </Text>
            ))}
          </View>
        </View>

        <View className={`rounded-[26px] border border-emerald-100 bg-white p-5 shadow-premium ${isRtl ? "items-end" : "items-start"}`}>
          <Briefcase color="#4F46E5" size={22} />
          <Text className="mt-3 text-sm font-black uppercase text-indigo-600">{t("auth.profession")}</Text>
          <Text className="mt-1 text-lg font-black text-emerald-900">
            {profile?.profession ?? (profile?.role === "driver" ? t("onboarding.driver") : t("auth.studentPlaceholder"))}
          </Text>
        </View>

        <View className={`rounded-[26px] border border-emerald-100 bg-white p-5 shadow-premium ${isRtl ? "items-end" : "items-start"}`}>
          <Star color="#F59E0B" fill="#F59E0B" size={22} />
          <Text className="mt-3 text-sm font-black uppercase text-indigo-600">{t("profile.rating")}</Text>
          <Text className="mt-1 text-lg font-black text-emerald-900">{profile?.rating ?? t("profile.newUser")}</Text>
        </View>

        <View className={`rounded-[26px] border border-emerald-100 bg-white p-5 shadow-premium ${isRtl ? "items-end" : "items-start"}`}>
          <CarFront color="#047857" size={22} />
          <Text className="mt-3 text-sm font-black uppercase text-indigo-600">{t("profile.totalRides")}</Text>
          <Text className="mt-1 text-lg font-black text-emerald-900">{profile?.totalRides ?? 0}</Text>
        </View>
      </View>

      <View className={`gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
        <Pressable className="flex-1 rounded-3xl bg-indigo-600 px-4 py-4" onPress={() => router.push("/notifications")}>
          <View className="items-center gap-2">
            <Bell color="#FFFFFF" size={19} />
            <Text className="text-center font-black text-white">{t("notifications.title")}</Text>
          </View>
        </Pressable>
        <Pressable className="flex-1 rounded-3xl bg-emerald-900 px-4 py-4" onPress={() => router.push("/bookings")}>
          <Text className="text-center font-black text-white">{t("bookings.title")}</Text>
        </Pressable>
      </View>

      <Pressable className="rounded-3xl bg-amber-100 px-4 py-4" onPress={() => router.push("/safety")}>
        <View className={`items-center justify-center gap-2 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          <ShieldCheck color="#B45309" size={20} />
          <Text className="text-center font-black text-amber-700">{t("trust.title")}</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}
