import { LucideIcon } from "lucide-react-native";
import { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

import { useLanguage } from "@/i18n/LanguageProvider";

type RegistrationShellProps = PropsWithChildren<{
  description: string;
  icon: LucideIcon;
  title: string;
  overline: string;
}>;

export function RegistrationShell({
  children,
  description,
  icon: Icon,
  overline,
  title,
}: RegistrationShellProps) {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-canvas"
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow justify-center px-6 py-8"
        keyboardShouldPersistTaps="handled"
      >
        <View className="rounded-[30px] border border-emerald-100 bg-white p-6 shadow-premium">
          <View
            className={`mb-6 items-center gap-4 ${isRtl ? "flex-row-reverse" : "flex-row"}`}
          >
            <View className="h-16 w-16 items-center justify-center rounded-[26px] bg-emerald-900">
              <Icon color="#FFFFFF" size={30} strokeWidth={2.4} />
            </View>
            <View className="min-w-0 flex-1">
              <Text
                className={`text-xs font-black uppercase text-indigo-600 ${
                  isRtl ? "text-right" : "text-left"
                }`}
              >
                {overline}
              </Text>
              <Text
                className={`mt-2 text-3xl font-black leading-tight text-emerald-900 ${
                  isRtl ? "text-right" : "text-left"
                }`}
              >
                {title}
              </Text>
            </View>
          </View>
          <Text
            className={`mb-6 text-base leading-7 text-muted ${
              isRtl ? "text-right" : "text-left"
            }`}
          >
            {description}
          </Text>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
