import { Globe2 } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { languageLabels } from "@/i18n";
import { useLanguage } from "@/i18n/LanguageProvider";

export function LanguageSwitcher() {
  const { t } = useTranslation();
  const { language, toggleLanguage } = useLanguage();

  return (
    <Pressable
      accessibilityLabel={t("app.language")}
      accessibilityRole="button"
      className="active:scale-95"
      onPress={toggleLanguage}
    >
      <View className="h-11 flex-row items-center gap-2 rounded-full border border-emerald-100 bg-white px-3 shadow-sm">
        <View className="h-7 w-7 items-center justify-center rounded-full bg-indigo-50">
          <Globe2 color="#4F46E5" size={16} strokeWidth={2.4} />
        </View>
        <Text className="text-sm font-black text-emerald-900">
          {languageLabels[language]}
        </Text>
      </View>
    </Pressable>
  );
}
