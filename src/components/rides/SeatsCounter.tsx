import { Minus, Plus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { useLanguage } from "@/i18n/LanguageProvider";

type SeatsCounterProps = {
  label: string;
  onChange: (value: number) => void;
  value: number;
};

export function SeatsCounter({ label, onChange, value }: SeatsCounterProps) {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  return (
    <View
      className={`items-center justify-between rounded-3xl border border-emerald-100 bg-white p-4 ${
        isRtl ? "flex-row-reverse" : "flex-row"
      }`}
    >
      <Text className="text-base font-black text-emerald-900">{label}</Text>
      <View className={`items-center gap-4 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
        <Pressable
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50"
          onPress={() => onChange(Math.max(1, value - 1))}
        >
          <Minus color="#047857" size={18} strokeWidth={3} />
        </Pressable>
        <Text className="min-w-8 text-center text-2xl font-black text-indigo-600">{value}</Text>
        <Pressable
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600"
          onPress={() => onChange(Math.min(8, value + 1))}
        >
          <Plus color="#FFFFFF" size={18} strokeWidth={3} />
        </Pressable>
      </View>
    </View>
  );
}
