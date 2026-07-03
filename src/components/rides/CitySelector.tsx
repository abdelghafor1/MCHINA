import { ChevronDown, MapPin } from "lucide-react-native";
import { useState } from "react";
import { I18nManager, Pressable, Text, View } from "react-native";

import { MOROCCAN_CITIES, CityId } from "@/data/cities";

type CitySelectorProps = {
  isRtl?: boolean;
  label: string;
  onChange: (cityId: CityId) => void;
  value: CityId;
  translateCity: (cityId: CityId) => string;
};

export function CitySelector({
  isRtl = I18nManager.isRTL,
  label,
  onChange,
  translateCity,
  value,
}: CitySelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (cityId: CityId) => {
    onChange(cityId);
    setIsOpen(false);
  };

  return (
    <View>
      <Text
        className={`mb-2 text-sm font-black text-emerald-900 ${
          isRtl ? "text-right" : "text-left"
        }`}
      >
        {label}
      </Text>

      <Pressable
        accessibilityRole="button"
        className={`min-h-16 items-center gap-3 rounded-3xl border border-emerald-100 bg-white px-4 shadow-sm ${
          isRtl ? "flex-row-reverse" : "flex-row"
        }`}
        onPress={() => setIsOpen((current) => !current)}
      >
        <View className="h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50">
          <MapPin color="#047857" size={19} strokeWidth={2.4} />
        </View>
        <Text
          className={`min-w-0 flex-1 text-base font-black text-emerald-900 ${
            isRtl ? "text-right" : "text-left"
          }`}
        >
          {translateCity(value)}
        </Text>
        <View
          className="h-9 w-9 items-center justify-center rounded-full bg-indigo-50"
          style={{ transform: [{ rotate: isOpen ? "180deg" : "0deg" }] }}
        >
          <ChevronDown color="#4F46E5" size={18} strokeWidth={3} />
        </View>
      </Pressable>

      {isOpen ? (
        <View className="mt-3 gap-2 rounded-[26px] border border-emerald-100 bg-emerald-50/40 p-2">
          {MOROCCAN_CITIES.map((city) => {
            const isSelected = city.id === value;

            return (
              <Pressable
                accessibilityRole="button"
                className={`rounded-2xl border ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50"
                    : "border-emerald-100 bg-white"
                }`}
                key={city.id}
                onPress={() => handleSelect(city.id)}
              >
                <Text
                  className={`overflow-hidden px-4 py-3 text-sm font-black ${
                    isSelected ? "text-indigo-700" : "text-muted"
                  } ${isRtl ? "text-right" : "text-left"}`}
                >
                  {isSelected ? "* " : ""}
                  {translateCity(city.id)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
