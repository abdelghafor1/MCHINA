import * as Linking from "expo-linking";
import { AlertTriangle, Check, MessageCircle, Phone, Star, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";

import { useLanguage } from "@/i18n/LanguageProvider";
import {
  BookingDocument,
  getFirebaseErrorDetails,
  getCurrentUserId,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  submitRideRating,
  subscribeToCurrentUserBookings,
  updateBookingStatus,
} from "@/services/firebase";

export default function BookingsScreen() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const [bookings, setBookings] = useState<BookingDocument[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const statusSteps: BookingDocument["status"][] = ["pending", "accepted", "completed"];

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setBookings([]);
      setIsLoading(false);
      return;
    }

    try {
      getCurrentUserId().then(setCurrentUserId).catch(() => setCurrentUserId(null));

      return subscribeToCurrentUserBookings(
        (nextBookings) => {
          setBookings(nextBookings);
          setIsLoading(false);
        },
        (error) => {
          console.error("[Bookings] subscription failed", getFirebaseErrorDetails(error));
          setMessage(t("errors.generic"));
          setIsLoading(false);
        },
      );
    } catch (error) {
      console.error("[Bookings] load failed", getFirebaseErrorDetails(error));
      setMessage(t("errors.generic"));
      setIsLoading(false);
      return undefined;
    }
  }, [t]);

  const handleRate = async (booking: BookingDocument, rating: number) => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setMessage(t("bookings.ratingSaved"));
      return;
    }

    try {
      await submitRideRating({ booking, rating });
      setMessage(t("bookings.ratingSaved"));
    } catch (error) {
      console.error("[Bookings] rating failed", getFirebaseErrorDetails(error));
      setMessage(t("errors.generic"));
    }
  };

  const handleBookingStatus = async (booking: BookingDocument, status: BookingDocument["status"]) => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setBookings((currentBookings) =>
        currentBookings.map((currentBooking) =>
          currentBooking.id === booking.id ? { ...currentBooking, status } : currentBooking,
        ),
      );
      setMessage(t(`bookings.${status}Message`, { defaultValue: t("bookings.updatedMessage") }));
      return;
    }

    try {
      await updateBookingStatus(booking.id, status);
      setMessage(t(`bookings.${status}Message`, { defaultValue: t("bookings.updatedMessage") }));
    } catch (error) {
      console.error("[Bookings] status update failed", getFirebaseErrorDetails(error));
      setMessage(t("errors.generic"));
    }
  };

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-5 px-6 py-6">
      <View className="rounded-[30px] border border-emerald-100 bg-white p-6 shadow-premium">
        <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
          {t("bookings.overline")}
        </Text>
        <Text className={`mt-2 text-3xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
          {t("bookings.title")}
        </Text>
      </View>

      {message ? (
        <Text className={`rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-600 ${isRtl ? "text-right" : "text-left"}`}>
          {message}
        </Text>
      ) : null}

      {isLoading ? <ActivityIndicator color="#047857" /> : null}

      {!isLoading && !bookings.length ? (
        <Text className="rounded-[26px] border border-emerald-100 bg-white p-5 text-center font-bold text-muted shadow-premium">
          {t("bookings.empty")}
        </Text>
      ) : null}

      {bookings.map((booking) => {
        const isDriverBooking = currentUserId === booking.driverId;
        const callPhone = isDriverBooking ? booking.passengerPhone : booking.driverPhone;
        const reportTargetUserId = isDriverBooking ? booking.passengerId : booking.driverId;
        const canChat = booking.status === "accepted" || booking.status === "completed";
        const canRate = booking.status === "completed";
        const canPassengerCancel =
          !isDriverBooking && (booking.status === "pending" || booking.status === "accepted");
        const canDriverDecide = isDriverBooking && booking.status === "pending";
        const canDriverComplete = isDriverBooking && booking.status === "accepted";
        const canDriverCancel = isDriverBooking && booking.status === "accepted";
        const currentStatusIndex =
          booking.status === "rejected" || booking.status === "cancelled"
            ? 0
            : Math.max(0, statusSteps.indexOf(booking.status));

        return (
        <View className="rounded-[28px] border border-emerald-100 bg-white p-5 shadow-premium" key={booking.id}>
          <View className={`items-start justify-between gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            <View className="min-w-0 flex-1">
              <Text className={`text-xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                {isDriverBooking ? booking.passengerName : booking.driverName}
              </Text>
              <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                {booking.routeLabel}
              </Text>
            </View>
            <Text className="rounded-full bg-indigo-50 px-3 py-2 text-xs font-black text-indigo-600">
              {t(`bookings.${booking.status}`)}
            </Text>
          </View>

          <View className="mt-4 rounded-3xl bg-emerald-50/60 p-4">
            <Text className={`text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("tripStatus.title", { defaultValue: "Trip progress" })}
            </Text>
            <View className={`mt-3 gap-2 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              {statusSteps.map((step, index) => (
                <View className="flex-1" key={step}>
                  <View
                    className={`h-2 rounded-full ${
                      index <= currentStatusIndex &&
                      booking.status !== "rejected" &&
                      booking.status !== "cancelled"
                        ? "bg-emerald-700"
                        : "bg-emerald-100"
                    }`}
                  />
                  <Text className="mt-2 text-center text-[10px] font-black text-emerald-900">
                    {t(`tripStatus.${step}`, { defaultValue: t(`bookings.${step}`) })}
                  </Text>
                </View>
              ))}
            </View>
            {booking.status === "rejected" || booking.status === "cancelled" ? (
              <Text className="mt-3 text-center text-xs font-black text-amber-700">
                {t(`tripStatus.${booking.status}`, { defaultValue: t(`bookings.${booking.status}`) })}
              </Text>
            ) : null}
          </View>

          <View className={`mt-4 gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            <Pressable
              className={`flex-1 rounded-3xl px-4 py-4 ${canChat ? "bg-indigo-600" : "bg-indigo-600/40"}`}
              disabled={!canChat}
              onPress={() => router.push(`/chat/${booking.chatId}`)}
            >
              <View className="items-center gap-2">
                <MessageCircle color="#FFFFFF" size={18} />
                <Text className="text-center font-black text-white">{t("passenger.chat")}</Text>
              </View>
            </Pressable>
            <Pressable
              className={`flex-1 rounded-3xl px-4 py-4 ${callPhone ? "bg-emerald-900" : "bg-emerald-900/40"}`}
              disabled={!callPhone}
              onPress={() => {
                if (callPhone) {
                  Linking.openURL(`tel:${callPhone}`);
                }
              }}
            >
              <View className="items-center gap-2">
                <Phone color="#FFFFFF" size={18} />
                <Text className="text-center font-black text-white">{t("passenger.call")}</Text>
              </View>
            </Pressable>
          </View>

          <Pressable
            className={`mt-3 rounded-3xl bg-amber-100 px-4 py-4 ${isRtl ? "flex-row-reverse" : "flex-row"} items-center justify-center gap-2`}
            onPress={() =>
              router.push({
                pathname: "/safety",
                params: {
                  bookingId: booking.id,
                  targetUserId: reportTargetUserId,
                },
              })
            }
          >
            <AlertTriangle color="#B45309" size={18} />
            <Text className="text-center font-black text-amber-700">{t("trust.reportTitle")}</Text>
          </Pressable>

          {canDriverDecide ? (
            <View className={`mt-3 gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              <Pressable
                accessibilityRole="button"
                className="flex-1 rounded-3xl bg-emerald-900 px-4 py-4"
                onPress={() => handleBookingStatus(booking, "accepted")}
              >
                <View className="items-center gap-2">
                  <Check color="#FFFFFF" size={18} />
                  <Text className="text-center font-black text-white">{t("bookings.accept")}</Text>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                className="flex-1 rounded-3xl bg-rose-600 px-4 py-4"
                onPress={() => handleBookingStatus(booking, "rejected")}
              >
                <View className="items-center gap-2">
                  <X color="#FFFFFF" size={18} />
                  <Text className="text-center font-black text-white">{t("bookings.reject")}</Text>
                </View>
              </Pressable>
            </View>
          ) : null}

          {canPassengerCancel || canDriverCancel ? (
            <Pressable
              accessibilityRole="button"
              className="mt-3 rounded-3xl bg-rose-600 px-4 py-4"
              onPress={() => handleBookingStatus(booking, "cancelled")}
            >
              <Text className="text-center font-black text-white">{t("bookings.cancel")}</Text>
            </Pressable>
          ) : null}

          {canDriverComplete ? (
            <Pressable
              accessibilityRole="button"
              className="mt-3 rounded-3xl bg-emerald-900 px-4 py-4"
              onPress={() => handleBookingStatus(booking, "completed")}
            >
              <Text className="text-center font-black text-white">{t("bookings.complete")}</Text>
            </Pressable>
          ) : null}

          {canRate ? (
          <View className={`mt-4 items-center gap-2 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            {[1, 2, 3, 4, 5].map((rating) => (
              <Pressable
                accessibilityRole="button"
                className="h-10 w-10 items-center justify-center rounded-full bg-amber-100"
                key={rating}
                onPress={() => handleRate(booking, rating)}
              >
                <Star color="#F59E0B" fill="#F59E0B" size={16} />
              </Pressable>
            ))}
          </View>
          ) : null}
        </View>
        );
      })}
    </ScrollView>
  );
}
