import { Text, View } from "react-native";

import { City } from "@/data/cities";
import { useLanguage } from "@/i18n/LanguageProvider";

type RouteMapPreviewProps = {
  departure: City;
  destination: City;
  departureLabel: string;
  destinationLabel: string;
};

export function RouteMapPreview({
  departure,
  departureLabel,
  destination,
  destinationLabel,
}: RouteMapPreviewProps) {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  return (
    <View className="h-44 overflow-hidden rounded-[28px] border border-emerald-100 bg-emerald-900 p-5">
      <View className="absolute left-8 right-8 top-20 h-1 rounded-full bg-white/25" />
      <View className="absolute left-10 top-16 h-9 w-9 rounded-full border-4 border-white bg-emerald-500" />
      <View className="absolute right-10 top-16 h-9 w-9 rounded-full border-4 border-white bg-indigo-500" />
      <Text className={`text-sm font-black text-white ${isRtl ? "text-right" : "text-left"}`}>
        {departureLabel}
      </Text>
      <Text
        className={`absolute bottom-5 text-sm font-black text-white ${
          isRtl ? "left-5 text-left" : "right-5 text-right"
        }`}
      >
        {destinationLabel}
      </Text>
      <Text className="absolute bottom-5 left-5 text-[10px] font-bold text-white/60">
        {departure.coordinates.lat.toFixed(2)}, {destination.coordinates.lng.toFixed(2)}
      </Text>
    </View>
  );
}
