import { router } from "expo-router";
import { BriefcaseBusiness, Phone, UserRound } from "lucide-react-native";
import { useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { FormField } from "@/components/forms/FormField";
import { RegistrationShell } from "@/components/forms/RegistrationShell";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  getFirebaseErrorDetails,
  getFirebaseErrorMessageKey,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  saveUserProfile,
} from "@/services/firebase";
import { isValidMoroccanPhone, maskMoroccanPhone, normalizeMoroccanPhone } from "@/utils/phone";

export default function PassengerRegisterScreen() {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [profession, setProfession] = useState("");
  const [errors, setErrors] = useState<{ fullName?: string; phoneNumber?: string; profession?: string; submit?: string }>(
    {},
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const nextErrors: typeof errors = {};

    if (!fullName.trim()) {
      nextErrors.fullName = t("errors.requiredField");
    }

    if (!profession.trim()) {
      nextErrors.profession = t("errors.requiredField");
    }

    if (!phoneNumber.trim()) {
      nextErrors.phoneNumber = t("errors.requiredField");
    } else if (!isValidMoroccanPhone(phoneNumber)) {
      nextErrors.phoneNumber = t("errors.invalidPhone");
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      router.replace("/passenger/home");
      return;
    }

    const normalizedPhone = normalizeMoroccanPhone(phoneNumber);

    setIsSubmitting(true);
    setErrors({});

    try {
      await saveUserProfile({
        fullName: fullName.trim(),
        phoneMasked: maskMoroccanPhone(normalizedPhone),
        phoneNumber: normalizedPhone,
        preferredLanguage: language,
        profession: profession.trim(),
        role: "passenger",
      });
      router.replace("/passenger/home");
    } catch (error) {
      console.error("Passenger registration failed", getFirebaseErrorDetails(error));
      setErrors({ submit: t(getFirebaseErrorMessageKey(error)) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <RegistrationShell
      description={t("onboarding.passengerDescription")}
      icon={UserRound}
      overline={t("onboarding.passenger")}
      title={t("auth.registerPassenger")}
    >
      <View className="gap-4">
        <FormField
          autoCapitalize="words"
          autoComplete="name"
          error={errors.fullName}
          icon={UserRound}
          label={t("auth.fullName")}
          onChangeText={setFullName}
          placeholder={t("auth.fullName")}
          returnKeyType="next"
          value={fullName}
        />
        <FormField
          autoComplete="tel"
          error={errors.phoneNumber}
          icon={Phone}
          keyboardType="phone-pad"
          label={t("auth.phoneNumber")}
          onChangeText={setPhoneNumber}
          placeholder="+212 6..."
          returnKeyType="next"
          value={phoneNumber}
        />
        <FormField
          autoCapitalize="words"
          error={errors.profession}
          icon={BriefcaseBusiness}
          label={t("auth.profession")}
          onChangeText={setProfession}
          placeholder={t("auth.studentPlaceholder")}
          returnKeyType="done"
          value={profession}
        />
      </View>

      {errors.submit ? (
        <Text
          className={`mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-500 ${
            direction === "rtl" ? "text-right" : "text-left"
          }`}
        >
          {errors.submit}
        </Text>
      ) : null}

      <SubmitButton
        disabled={isSubmitting}
        isLoading={isSubmitting}
        label={t("common.confirm")}
        onPress={handleSubmit}
      />

    </RegistrationShell>
  );
}
