import { PropsWithChildren } from "react";
import { View } from "react-native";

import { useLanguage } from "@/i18n/LanguageProvider";

export function AppShell({ children }: PropsWithChildren) {
  const { direction } = useLanguage();

  return (
    <View className="flex-1 bg-canvas" style={{ direction }}>
      {children}
    </View>
  );
}
