import { Pressable, Text, View } from "react-native";

type VehicleSeatMapProps = {
  isRtl: boolean;
  onSelectionChange: (count: number) => void;
  selectedSeatIds: string[];
  setSelectedSeatIds: (seatIds: string[]) => void;
};

const availableSeats = [
  { id: "rear-left", label: "A" },
  { id: "rear-right", label: "B" },
];

export function VehicleSeatMap({
  isRtl,
  onSelectionChange,
  selectedSeatIds,
  setSelectedSeatIds,
}: VehicleSeatMapProps) {
  const toggleSeat = (seatId: string) => {
    const nextSeatIds = selectedSeatIds.includes(seatId)
      ? selectedSeatIds.filter((id) => id !== seatId)
      : [...selectedSeatIds, seatId];

    setSelectedSeatIds(nextSeatIds);
    onSelectionChange(nextSeatIds.length);
  };

  return (
    <View className="mt-5 rounded-[30px] border border-emerald-100 bg-white p-4 shadow-premium">
      <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
        Co-voyageurs
      </Text>
      <View className="mt-4 rounded-[28px] bg-emerald-50 p-4">
        <View className="mb-4 rounded-t-[24px] border-b-4 border-emerald-200 bg-white/70 px-4 py-3">
          <View className="mx-auto h-8 w-8 items-center justify-center rounded-full border-[3px] border-emerald-900">
            <View className="h-[3px] w-5 rounded-full bg-emerald-900" />
          </View>
        </View>
        <View className={`gap-4 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          <View className="flex-1 rounded-3xl bg-emerald-900 px-3 py-4">
            <Text className="text-center text-xs font-black uppercase text-white/70">Driver</Text>
            <View className="mx-auto mt-3 h-14 w-14 items-center justify-center rounded-full bg-white">
              <Text className="text-lg font-black text-emerald-900">D</Text>
            </View>
          </View>
          <View className="flex-1 rounded-3xl border border-indigo-100 bg-indigo-50 px-3 py-4">
            <Text className="text-center text-xs font-black uppercase text-indigo-600">Occupé</Text>
            <View className="mx-auto mt-3 h-14 w-14 items-center justify-center rounded-full bg-indigo-600">
              <Text className="text-lg font-black text-white">Y</Text>
            </View>
            <Text className="mt-2 text-center text-xs font-black text-indigo-700">Youssef A.</Text>
          </View>
        </View>

        <View className={`mt-4 gap-4 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          {availableSeats.map((seat) => {
            const isSelected = selectedSeatIds.includes(seat.id);

            return (
              <Pressable
                accessibilityRole="button"
                className={`flex-1 rounded-3xl border px-3 py-4 ${
                  isSelected
                    ? "border-emerald-900 bg-emerald-900"
                    : "border-emerald-200 bg-white"
                }`}
                key={seat.id}
                onPress={() => toggleSeat(seat.id)}
              >
                <Text
                  className={`text-center text-xs font-black uppercase ${
                    isSelected ? "text-white/70" : "text-emerald-700"
                  }`}
                >
                  Disponible
                </Text>
                <View
                  className={`mx-auto mt-3 h-14 w-14 items-center justify-center rounded-full ${
                    isSelected ? "bg-white" : "bg-emerald-50"
                  }`}
                >
                  <Text
                    className={`text-lg font-black ${
                      isSelected ? "text-emerald-900" : "text-emerald-700"
                    }`}
                  >
                    {seat.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <View className="mt-4 rounded-b-[24px] border-t-2 border-dashed border-emerald-200 py-3">
          <Text className="text-center text-xs font-black uppercase text-muted">Coffre/Bagages</Text>
        </View>
      </View>
    </View>
  );
}
