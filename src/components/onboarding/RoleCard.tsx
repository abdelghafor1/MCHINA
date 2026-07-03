import { Check, LucideIcon } from "lucide-react-native";
import { ReactNode, useEffect, useRef } from "react";
import { Animated, Platform, Pressable, Text, View } from "react-native";

import { useLanguage } from "@/i18n/LanguageProvider";

type RoleCardProps = {
  accent: "emerald" | "indigo";
  description: string;
  icon: LucideIcon;
  isSelected: boolean;
  label: string;
  onPress: () => void;
  overline: ReactNode;
};

const accentTokens = {
  emerald: {
    activeBorder: "border-emerald-600",
    activeGlow: "bg-emerald-50",
    badge: "bg-emerald-600",
    icon: "#047857",
    iconBg: "bg-emerald-50",
    ring: "bg-emerald-100",
  },
  indigo: {
    activeBorder: "border-indigo-600",
    activeGlow: "bg-indigo-50",
    badge: "bg-indigo-600",
    icon: "#4F46E5",
    iconBg: "bg-indigo-50",
    ring: "bg-indigo-100",
  },
};

const useNativeAnimationDriver = Platform.OS !== "web";

export function RoleCard({
  accent,
  description,
  icon: Icon,
  isSelected,
  label,
  onPress,
  overline,
}: RoleCardProps) {
  const { direction } = useLanguage();
  const scale = useRef(new Animated.Value(1)).current;
  const selectedProgress = useRef(new Animated.Value(isSelected ? 1 : 0)).current;
  const tokens = accentTokens[accent];

  useEffect(() => {
    Animated.spring(selectedProgress, {
      friction: 8,
      tension: 130,
      toValue: isSelected ? 1 : 0,
      useNativeDriver: useNativeAnimationDriver,
    }).start();
  }, [isSelected, selectedProgress]);

  const onPressIn = () => {
    Animated.spring(scale, {
      friction: 8,
      tension: 180,
      toValue: 0.98,
      useNativeDriver: useNativeAnimationDriver,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      friction: 7,
      tension: 140,
      toValue: 1,
      useNativeDriver: useNativeAnimationDriver,
    }).start();
  };

  return (
    <Pressable
      accessibilityRole="button"
      className="w-full"
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View
        className={`overflow-hidden rounded-[28px] border bg-white p-5 shadow-premium ${
          isSelected ? `${tokens.activeBorder} ${tokens.activeGlow}` : "border-emerald-100"
        }`}
        style={{ transform: [{ scale }] }}
      >
        <View
          className={`items-center gap-4 ${
            direction === "rtl" ? "flex-row-reverse" : "flex-row"
          }`}
        >
          <View className={`h-16 w-16 items-center justify-center rounded-3xl ${tokens.iconBg}`}>
            <View className={`absolute h-20 w-20 rounded-full ${tokens.ring} opacity-60`} />
            <Icon color={tokens.icon} size={34} strokeWidth={2.3} />
          </View>

          <View className="min-w-0 flex-1">
            <Text
              className={`text-xs font-black uppercase text-indigo-600 ${
                direction === "rtl" ? "text-right" : "text-left"
              }`}
            >
              {overline}
            </Text>
            <Text
              className={`mt-1 text-2xl font-black text-emerald-900 ${
                direction === "rtl" ? "text-right" : "text-left"
              }`}
            >
              {label}
            </Text>
            <Text
              className={`mt-2 text-sm leading-6 text-muted ${
                direction === "rtl" ? "text-right" : "text-left"
              }`}
            >
              {description}
            </Text>
          </View>

          <Animated.View
            className={`h-8 w-8 items-center justify-center rounded-full ${tokens.badge}`}
            style={{
              opacity: selectedProgress,
              transform: [
                {
                  scale: selectedProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 1],
                  }),
                },
              ],
            }}
          >
            <Check color="#FFFFFF" size={17} strokeWidth={3} />
          </Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  );
}
