import { LucideIcon } from "lucide-react-native";
import { Text, TextInput, TextInputProps, View } from "react-native";

import { useLanguage } from "@/i18n/LanguageProvider";

type FormFieldProps = TextInputProps & {
  error?: string;
  icon: LucideIcon;
  label: string;
};

export function FormField({ error, icon: Icon, label, ...inputProps }: FormFieldProps) {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  return (
    <View>
      <Text
        className={`mb-2 text-sm font-black text-emerald-900 ${
          isRtl ? "text-right" : "text-left"
        }`}
      >
        {label}
      </Text>
      <View
        className={`min-h-16 items-center gap-3 rounded-3xl border bg-emerald-50/40 px-4 ${
          error ? "border-amber-500" : "border-emerald-100"
        } ${isRtl ? "flex-row-reverse" : "flex-row"}`}
      >
        <View className="h-10 w-10 items-center justify-center rounded-2xl bg-white">
          <Icon color={error ? "#F59E0B" : "#047857"} size={20} strokeWidth={2.4} />
        </View>
        <TextInput
          accessibilityLabel={label}
          className={`min-w-0 flex-1 text-base font-semibold text-ink outline-none ${
            isRtl ? "text-right" : "text-left"
          }`}
          placeholderTextColor="#8EA19A"
          style={{ writingDirection: direction }}
          {...inputProps}
        />
      </View>
      {error ? (
        <Text
          className={`mt-2 text-xs font-bold text-amber-500 ${
            isRtl ? "text-right" : "text-left"
          }`}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
