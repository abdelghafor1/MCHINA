import { ArrowLeft, ArrowRight } from "lucide-react-native";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { useLanguage } from "@/i18n/LanguageProvider";

type SubmitButtonProps = {
  disabled?: boolean;
  isLoading?: boolean;
  label: string;
  onPress: () => void;
};

export function SubmitButton({ disabled, isLoading, label, onPress }: SubmitButtonProps) {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Icon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className="mt-6 active:scale-[0.98]"
      disabled={disabled || isLoading}
      onPress={onPress}
    >
      <View
        className={`h-16 items-center justify-center gap-3 rounded-3xl px-6 shadow-premium ${
          disabled || isLoading ? "bg-emerald-900/60" : "bg-emerald-900"
        } ${isRtl ? "flex-row-reverse" : "flex-row"}`}
      >
        {isLoading ? <ActivityIndicator color="#FFFFFF" /> : null}
        <Text className="text-lg font-black text-white">{label}</Text>
        {!isLoading ? (
          <View className="h-9 w-9 items-center justify-center rounded-full bg-white/15">
            <Icon color="#FFFFFF" size={20} strokeWidth={2.8} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
