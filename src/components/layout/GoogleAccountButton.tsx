import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import Svg, { Path } from "react-native-svg";

import { switchGoogleAccount } from "@/services/firebase";

function GoogleIcon() {
  return (
    <Svg height={18} viewBox="0 0 24 24" width={18}>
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

export function GoogleAccountButton() {
  const { t } = useTranslation();

  const handleSwitchAccount = async () => {
    try {
      await switchGoogleAccount();
    } finally {
      router.replace("/");
    }
  };

  return (
    <Pressable
      accessibilityLabel={t("auth.switchGoogleAccount")}
      accessibilityRole="button"
      className="active:scale-95"
      onPress={handleSwitchAccount}
    >
      <View className="h-11 w-11 items-center justify-center rounded-full border border-indigo-100 bg-white shadow-sm">
        <GoogleIcon />
      </View>
    </Pressable>
  );
}
