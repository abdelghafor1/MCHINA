import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { AlertTriangle, CarFront, MessageCircle, Phone, ShieldCheck, Star, UsersRound } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { VehicleSeatMap } from "@/components/rides/VehicleSeatMap";
import { CityId } from "@/data/cities";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  RideDocument,
  UserProfile,
  createBookingForRide,
  getFirebaseErrorDetails,
  getRideById,
  getUserProfileById,
  isFirebaseConfigured,
  isFirebaseMockConfig,
} from "@/services/firebase";

export default function RideDetailsScreen() {
  const { rideId } = useLocalSearchParams<{ rideId: string }>();
  const { i18n, t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const [ride, setRide] = useState<RideDocument | null>(null);
  const [driver, setDriver] = useState<UserProfile | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [selectedBookingSeats, setSelectedBookingSeats] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadRide = async () => {
      if (!rideId || !isFirebaseConfigured || isFirebaseMockConfig) {
        setMessage(t("ride.unavailable"));
        setIsLoading(false);
        return;
      }

      try {
        const nextRide = await getRideById(rideId);
        setRide(nextRide);
        if (nextRide) {
          setDriver(await getUserProfileById(nextRide.driverId));
        }
      } catch (error) {
        console.error("[Ride details] load failed", getFirebaseErrorDetails(error));
        setMessage(t("errors.generic"));
      } finally {
        setIsLoading(false);
      }
    };

    loadRide();
  }, [rideId, t]);

  const handleConfirmBooking = async () => {
    if (!ride) {
      return;
    }

    setIsBooking(true);
    setMessage(null);

    try {
      const { chatId } = await createBookingForRide(ride, selectedBookingSeats || 1);
      router.replace(`/chat/${chatId}`);
    } catch (error) {
      console.error("[Ride details] booking failed", getFirebaseErrorDetails(error));
      setMessage(t("errors.generic"));
    } finally {
      setIsBooking(false);
    }
  };

  const language = i18n.language as "en" | "fr" | "ar";
  const cityLabel = (city: RideDocument["departureCity"] | undefined, cityId: CityId | undefined) =>
    city?.name?.[language] ?? city?.name?.en ?? (cityId ? t(`cities.${cityId}`) : t("common.from"));
  const from = cityLabel(ride?.departureCity, ride?.departureCityId);
  const to = cityLabel(ride?.destinationCity, ride?.destinationCityId);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#047857" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-5 px-6 py-6">
      <View className="rounded-[30px] border border-emerald-100 bg-white p-6 shadow-premium">
        <View className={`items-start justify-between gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          <View className="min-w-0 flex-1">
            <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
              {t("ride.overline")}
            </Text>
            <Text className={`mt-2 text-3xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {from} {"->"} {to}
            </Text>
          </View>
          <View className="h-14 w-14 items-center justify-center rounded-full bg-emerald-900">
            <CarFront color="#FFFFFF" size={25} />
          </View>
        </View>
      </View>

      {message ? (
        <Text className={`rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-600 ${isRtl ? "text-right" : "text-left"}`}>
          {message}
        </Text>
      ) : null}

      {ride ? (
        <>
          <View className="rounded-[28px] border border-emerald-100 bg-white p-5 shadow-premium">
            <View className={`items-center gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              <View className="h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
                <Star color="#4F46E5" fill="#4F46E5" size={21} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className={`text-xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                  {ride.driverName}
                </Text>
                <Text className={`mt-1 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                  {t("profile.rating")}: {driver?.rating ?? ride.driverRating ?? t("profile.newUser")}
                </Text>
                <Text className={`mt-1 text-xs font-black ${driver?.isVerified ? "text-emerald-700" : "text-amber-600"} ${isRtl ? "text-right" : "text-left"}`}>
                  {driver?.isVerified ? t("trust.verified") : t("trust.notVerified")}
                </Text>
              </View>
            </View>
            <Text className={`mt-5 text-base font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
              {ride.travelDate} | {ride.travelTime} | {ride.availableSeats} {t("passenger.seatsLeft")}
            </Text>
          </View>

          <VehicleSeatMap
            isRtl={isRtl}
            onSelectionChange={setSelectedBookingSeats}
            selectedSeatIds={selectedSeatIds}
            setSelectedSeatIds={setSelectedSeatIds}
          />

          <Text className={`text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
            {selectedBookingSeats} {t("common.seats")}
          </Text>

          <Pressable
            accessibilityRole="button"
            className="h-16 items-center justify-center rounded-3xl bg-emerald-900 px-5 shadow-premium"
            disabled={isBooking}
            onPress={handleConfirmBooking}
          >
            <View className={`items-center gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              {isBooking ? <ActivityIndicator color="#FFFFFF" /> : <UsersRound color="#FFFFFF" size={20} />}
              <Text className="text-lg font-black text-white">{t("passenger.confirmBooking")}</Text>
            </View>
          </Pressable>

          <View className={`gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            <Pressable
              className={`flex-1 rounded-3xl px-4 py-4 ${driver?.phoneNumber ? "bg-emerald-50" : "bg-emerald-50/50"}`}
              disabled={!driver?.phoneNumber}
              onPress={() => {
                if (driver?.phoneNumber) {
                  Linking.openURL(`tel:${driver.phoneNumber}`);
                }
              }}
            >
              <View className="items-center gap-2">
                <Phone color="#047857" size={20} />
                <Text className="font-black text-emerald-900">{t("passenger.call")}</Text>
              </View>
            </Pressable>
            <Pressable className="flex-1 rounded-3xl bg-indigo-50 px-4 py-4" onPress={handleConfirmBooking}>
              <View className="items-center gap-2">
                <MessageCircle color="#4F46E5" size={20} />
                <Text className="font-black text-indigo-600">{t("passenger.chat")}</Text>
              </View>
            </Pressable>
          </View>

          <View className={`gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            <Pressable className="flex-1 rounded-3xl bg-amber-100 px-4 py-4" onPress={() => router.push("/safety")}>
              <View className="items-center gap-2">
                <ShieldCheck color="#B45309" size={20} />
                <Text className="text-center font-black text-amber-700">{t("trust.title")}</Text>
              </View>
            </Pressable>
            <Pressable
              className="flex-1 rounded-3xl bg-red-50 px-4 py-4"
              onPress={() =>
                router.push({
                  pathname: "/safety",
                  params: {
                    rideId: ride.id,
                    targetUserId: ride.driverId,
                  },
                })
              }
            >
              <View className="items-center gap-2">
                <AlertTriangle color="#DC2626" size={20} />
                <Text className="text-center font-black text-red-700">{t("trust.reportTitle")}</Text>
              </View>
            </Pressable>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}
