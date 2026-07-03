import { router, usePathname } from "expo-router";
import { ArrowLeft, ArrowRight } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/i18n/LanguageProvider";

const rootScreens = new Set(["/", "/driver/home", "/passenger/home"]);

export function HeaderBackButton() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  if (rootScreens.has(pathname) || !router.canGoBack()) {
    return null;
  }

  return (
    <Pressable
      accessibilityLabel={t("common.back")}
      accessibilityRole="button"
      className="active:scale-95"
      onPress={() => router.back()}
    >
      <View className="h-11 w-11 items-center justify-center rounded-full border border-emerald-100 bg-white shadow-sm">
        <BackIcon color="#047857" size={20} strokeWidth={2.8} />
      </View>
    </Pressable>
  );
}
