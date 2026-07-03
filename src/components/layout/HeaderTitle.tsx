import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function HeaderTitle() {
  const { t } = useTranslation();

  return (
    <View>
      <Text className="text-xl font-black text-emerald-900">{t("app.name")}</Text>
      <View className="mt-1 h-1 w-10 rounded-full bg-indigo-600" />
    </View>
  );
}
