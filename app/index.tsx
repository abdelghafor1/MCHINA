import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ArrowRight, CarFront, UserRound } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useTranslation } from "react-i18next";
import Svg, { Path } from "react-native-svg";

import { RoleCard } from "@/components/onboarding/RoleCard";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  getCurrentAuthRoute,
  getFirebaseErrorDetails,
  getFirebaseErrorMessageKey,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  signInWithGoogle,
  subscribeToAuthRoute,
} from "@/services/firebase";

type Role = "driver" | "passenger";

function GoogleIcon() {
  return (
    <Svg height={22} viewBox="0 0 24 24" width={22}>
      <Path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
        fill="#4285F4"
      />
      <Path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.24 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.97 20.53 7.68 23 12 23Z"
        fill="#34A853"
      />
      <Path
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.16A10.94 10.94 0 0 0 1 12c0 1.77.42 3.45 1.16 4.94l3.68-2.84Z"
        fill="#FBBC05"
      />
      <Path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.68 1 3.97 3.47 2.16 7.06L5.84 9.9C6.71 7.31 9.14 5.38 12 5.38Z"
        fill="#EA4335"
      />
    </Svg>
  );
}

export default function HomeScreen() {
  const { chooseRole } = useLocalSearchParams<{ chooseRole?: string }>();
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const [selectedRole, setSelectedRole] = useState<Role>("driver");
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [hasAuthenticated, setHasAuthenticated] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const isRtl = direction === "rtl";
  const loginLogoSize = Math.min(340, Math.max(260, width * 0.34));

  const destination = useMemo(
    () => (selectedRole === "driver" ? "/driver/register" : "/passenger/register"),
    [selectedRole],
  );

  const ContinueIcon = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      if (chooseRole === "1") {
        setHasAuthenticated(true);
        setAuthMessage(t("auth.chooseRoleAfterGoogle"));
      }
      setIsCheckingSession(false);
      return;
    }

    return subscribeToAuthRoute(
      (route, hasSession) => {
        if (route && chooseRole !== "1") {
          router.replace(route);
          return;
        }

        setHasAuthenticated(hasSession);
        setAuthMessage(hasSession ? t("auth.chooseRoleAfterGoogle") : null);
        setIsCheckingSession(false);
      },
      (error) => {
        console.error("Auth session check failed", getFirebaseErrorDetails(error));
        setAuthMessage(t(getFirebaseErrorMessageKey(error)));
        setIsCheckingSession(false);
      },
    );
  }, [chooseRole, t]);

  const handleGoogleSignIn = async () => {
    setAuthMessage(null);

    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setHasAuthenticated(true);
      setAuthMessage(t("auth.chooseRoleAfterGoogle"));
      return;
    }

    setIsSigningIn(true);

    try {
      await signInWithGoogle();
      const route = await getCurrentAuthRoute();

      if (route) {
        router.replace(route);
        return;
      }

      setHasAuthenticated(true);
      setAuthMessage(t("auth.chooseRoleAfterGoogle"));
    } catch (error) {
      console.error("Google sign-in failed", getFirebaseErrorDetails(error));
      setAuthMessage(t(getFirebaseErrorMessageKey(error)));
    } finally {
      setIsSigningIn(false);
    }
  };

  if (isCheckingSession) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-6">
        <ActivityIndicator color="#047857" size="large" />
        <Text className={`mt-4 text-center text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
          {t("common.loading")}
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas px-6 pb-8 pt-6">
      <View className="flex-1 justify-center">
        <View className="mb-8">
          {!hasAuthenticated ? (
            <View className="mb-6 items-center">
              <View
                className="border border-emerald-100 bg-white p-3 shadow-premium"
                style={{ borderRadius: loginLogoSize * 0.24 }}
              >
                <Image
                  accessibilityIgnoresInvertColors
                  source={require("../assets/mchiina-logo-option-1.png")}
                  style={{
                    width: loginLogoSize,
                    height: loginLogoSize,
                    borderRadius: loginLogoSize * 0.2,
                  }}
                  resizeMode="contain"
                />
              </View>
            </View>
          ) : null}

          <View
            className={`mb-5 flex-row items-center gap-3 ${isRtl ? "flex-row-reverse" : ""}`}
          >
            <View className="h-12 w-12 items-center justify-center rounded-3xl bg-emerald-900 shadow-premium">
              <CarFront color="#FFFFFF" size={25} strokeWidth={2.4} />
            </View>
            <View className="h-3 flex-1 rounded-full bg-emerald-100">
              <View className="h-3 w-2/3 rounded-full bg-indigo-600" />
            </View>
          </View>

          <Text
            className={`text-sm font-black uppercase text-indigo-600 ${
              isRtl ? "text-right" : "text-left"
            }`}
          >
            {t("app.name")}
          </Text>
          <Text
            className={`mt-3 text-4xl font-black leading-tight text-emerald-900 ${
              isRtl ? "text-right" : "text-left"
            }`}
          >
            {hasAuthenticated ? t("onboarding.title") : t("auth.login")}
          </Text>
          <Text
            className={`mt-4 text-base leading-7 text-muted ${
              isRtl ? "text-right" : "text-left"
            }`}
          >
            {hasAuthenticated ? t("onboarding.subtitle") : t("auth.signInPrompt")}
          </Text>
        </View>

        <View className="gap-4">
          {!hasAuthenticated ? (
            <Pressable
              accessibilityRole="button"
              className="active:scale-[0.98]"
              disabled={isSigningIn}
              onPress={handleGoogleSignIn}
            >
              <View
                className={`min-h-16 items-center justify-center gap-3 rounded-3xl border border-emerald-100 bg-white px-6 shadow-premium ${
                  isRtl ? "flex-row-reverse" : "flex-row"
                }`}
              >
                {isSigningIn ? <ActivityIndicator color="#047857" /> : <GoogleIcon />}
                <Text className="text-base font-black text-emerald-900">{t("auth.continueWithGoogle")}</Text>
              </View>
            </Pressable>
          ) : null}
          {authMessage && !hasAuthenticated ? (
            <Text
              className={`rounded-2xl border px-4 py-3 text-sm font-bold ${
                hasAuthenticated
                  ? "border-indigo-100 bg-indigo-50 text-indigo-700"
                  : "border-amber-100 bg-amber-100 text-amber-600"
              } ${isRtl ? "text-right" : "text-left"}`}
            >
              {authMessage}
            </Text>
          ) : null}
          {hasAuthenticated ? (
            <>
              <RoleCard
                accent="emerald"
                description={t("onboarding.driverDescription")}
                icon={CarFront}
                isSelected={selectedRole === "driver"}
                label={t("onboarding.driver")}
                onPress={() => setSelectedRole("driver")}
                overline={t("onboarding.roleDriverOverline")}
              />
              <RoleCard
                accent="indigo"
                description={t("onboarding.passengerDescription")}
                icon={UserRound}
                isSelected={selectedRole === "passenger"}
                label={t("onboarding.passenger")}
                onPress={() => setSelectedRole("passenger")}
                overline={t("onboarding.rolePassengerOverline")}
              />
            </>
          ) : null}
        </View>
      </View>

      {hasAuthenticated ? (
        <Pressable
          accessibilityRole="button"
          className="active:scale-[0.98]"
          onPress={() => router.replace(destination)}
        >
          <View
            className={`h-16 items-center justify-center gap-3 rounded-3xl bg-emerald-900 px-6 shadow-premium ${
              isRtl ? "flex-row-reverse" : "flex-row"
            }`}
          >
            <Text className="text-lg font-black text-white">{t("common.continue")}</Text>
            <View className="h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <ContinueIcon color="#FFFFFF" size={20} strokeWidth={2.8} />
            </View>
          </View>
        </Pressable>
      ) : null}

    </View>
  );
}
