import * as Linking from "expo-linking";
import { useLocalSearchParams } from "expo-router";
import { AlertTriangle, Phone, Send, ShieldCheck } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SegmentedOptions } from "@/components/rides/SegmentedOptions";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  ReportReason,
  getFirebaseErrorDetails,
  getFirebaseErrorMessageKey,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  submitSafetyReport,
} from "@/services/firebase";

const emergencyContacts = [
  { key: "police", phone: "19" },
  { key: "ambulance", phone: "15" },
] as const;

const reportReasons: ReportReason[] = [
  "unsafe_behavior",
  "fake_ride",
  "harassment",
  "spam",
  "other",
];

export default function SafetyScreen() {
  const { bookingId, rideId, targetUserId } = useLocalSearchParams<{
    bookingId?: string;
    rideId?: string;
    targetUserId?: string;
  }>();
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const [reason, setReason] = useState<ReportReason>("unsafe_behavior");
  const [details, setDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmitReport = async () => {
    setMessage(null);

    if (!details.trim()) {
      setMessage(t("trust.reportDetailsRequired"));
      return;
    }

    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setDetails("");
      setMessage(t("trust.reportSent"));
      return;
    }

    setIsSubmitting(true);

    try {
      await submitSafetyReport({
        bookingId,
        details,
        reason,
        rideId,
        targetUserId,
      });
      setDetails("");
      setMessage(t("trust.reportSent"));
    } catch (error) {
      console.error("[Safety] report failed", getFirebaseErrorDetails(error));
      setMessage(t(getFirebaseErrorMessageKey(error)));
    } finally {
      setIsSubmitting(false);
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
              {t("trust.overline")}
            </Text>
            <Text className={`mt-1 text-3xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("trust.title")}
            </Text>
          </View>
        </View>
      </View>

      {message ? (
        <Text className={`rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-600 ${isRtl ? "text-right" : "text-left"}`}>
          {message}
        </Text>
      ) : null}

      <View className="gap-3 rounded-[28px] border border-emerald-100 bg-white p-5 shadow-premium">
        <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
          {t("trust.emergencyTitle")}
        </Text>
        <View className={`gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          {emergencyContacts.map((contact) => (
            <Pressable
              accessibilityRole="button"
              className="flex-1 rounded-3xl bg-red-50 px-4 py-4"
              key={contact.key}
              onPress={() => Linking.openURL(`tel:${contact.phone}`)}
            >
              <View className="items-center gap-2">
                <Phone color="#DC2626" size={20} />
                <Text className="text-center font-black text-red-700">
                  {t(`trust.${contact.key}`)} {contact.phone}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="gap-3 rounded-[28px] border border-emerald-100 bg-white p-5 shadow-premium">
        <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
          {t("trust.rulesTitle")}
        </Text>
        {["ruleRealRide", "ruleRespect", "ruleNoSpam", "ruleMeetPublic"].map((ruleKey) => (
          <View className={`items-start gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`} key={ruleKey}>
            <AlertTriangle color="#F59E0B" size={18} />
            <Text className={`flex-1 text-sm font-bold leading-6 text-muted ${isRtl ? "text-right" : "text-left"}`}>
              {t(`trust.${ruleKey}`)}
            </Text>
          </View>
        ))}
      </View>

      <View className="gap-4 rounded-[28px] border border-emerald-100 bg-white p-5 shadow-premium">
        <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
          {t("trust.reportTitle")}
        </Text>
        <SegmentedOptions
          onChange={setReason}
          options={reportReasons.map((value) => ({
            label: t(`trust.reasons.${value}`),
            value,
          }))}
          value={reason}
        />
        <TextInput
          className={`min-h-28 rounded-3xl border border-emerald-100 bg-emerald-50/40 px-4 py-4 font-bold text-ink ${
            isRtl ? "text-right" : "text-left"
          }`}
          multiline
          onChangeText={setDetails}
          placeholder={t("trust.reportPlaceholder")}
          placeholderTextColor="#8EA19A"
          style={{ textAlignVertical: "top", writingDirection: direction }}
          value={details}
        />
        <Pressable
          accessibilityRole="button"
          className={`h-16 items-center justify-center gap-3 rounded-3xl bg-emerald-900 px-5 ${
            isRtl ? "flex-row-reverse" : "flex-row"
          }`}
          disabled={isSubmitting}
          onPress={handleSubmitReport}
        >
          {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Send color="#FFFFFF" size={20} />}
          <Text className="text-lg font-black text-white">{t("trust.sendReport")}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
