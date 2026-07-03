import "@/styles/nativewindWeb";
import "@/i18n";
import "../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { LogBox, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { HeaderTitle } from "@/components/layout/HeaderTitle";
import { HeaderBackButton } from "@/components/layout/HeaderBackButton";
import { GoogleAccountButton } from "@/components/layout/GoogleAccountButton";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { NotificationBridge } from "@/components/layout/NotificationBridge";
import { LanguageProvider, useLanguage } from "@/i18n/LanguageProvider";

LogBox.ignoreLogs([
  "@firebase/auth",
  "Auth (12.14.0)",
  "Cannot connect to Expo CLI",
]);

function RootNavigator() {
  useLanguage();

  return (
    <>
      <StatusBar style="dark" />
      <NotificationBridge />
      <Stack
        screenOptions={{
          animation: "fade_from_bottom",
          contentStyle: { backgroundColor: "#F8FFFC" },
          headerBackTitle: "",
          headerLeft: () => <HeaderBackButton />,
          headerRight: () => (
            <View className="flex-row items-center gap-2">
              <LanguageSwitcher />
              <GoogleAccountButton />
              <LogoutButton />
            </View>
          ),
          headerShadowVisible: false,
          headerStyle: { backgroundColor: "#F8FFFC" },
          headerTitle: () => <HeaderTitle />,
        }}
      >
        <Stack.Screen
          name="driver/home"
          options={{
            headerBackVisible: false,
            headerLeft: () => null,
          }}
        />
        <Stack.Screen
          name="passenger/home"
          options={{
            headerBackVisible: false,
            headerLeft: () => null,
          }}
        />
        <Stack.Screen name="profile" />
        <Stack.Screen name="bookings" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="safety" />
        <Stack.Screen name="ride/[rideId]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <RootNavigator />
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
