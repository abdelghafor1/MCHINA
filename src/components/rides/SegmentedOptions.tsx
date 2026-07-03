import { Text, View } from "react-native";

import { useLanguage } from "@/i18n/LanguageProvider";

type Option<T extends string> = {
  label: string;
  value: T;
};

type SegmentedOptionsProps<T extends string> = {
  onChange: (value: T) => void;
  options: Option<T>[];
  value: T;
};

export function SegmentedOptions<T extends string>({
  onChange,
  options,
  value,
}: SegmentedOptionsProps<T>) {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  return (
    <View className={`gap-2 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <Text
            accessibilityRole="button"
            className={`flex-1 overflow-hidden rounded-2xl px-3 py-3 text-center text-xs font-black ${
              isSelected ? "bg-emerald-900 text-white" : "bg-white text-muted"
            }`}
            key={option.value}
            onPress={() => onChange(option.value)}
          >
            {option.label}
          </Text>
        );
      })}
    </View>
  );
}
