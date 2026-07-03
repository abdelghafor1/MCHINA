import { router } from "expo-router";
import { LogOut } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";

export function LogoutButton() {
  const { t } = useTranslation();

  const handleChooseRole = () => {
    router.replace({
      pathname: "/",
      params: { chooseRole: "1" },
    });
  };

  return (
    <Pressable
      accessibilityLabel={t("auth.chooseRole")}
      accessibilityRole="button"
      className="active:scale-95"
      onPress={handleChooseRole}
    >
      <View className="h-11 w-11 items-center justify-center rounded-full border border-emerald-100 bg-white shadow-sm">
        <LogOut color="#047857" size={18} strokeWidth={2.6} />
      </View>
    </Pressable>
  );
}
