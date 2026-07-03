import { router } from "expo-router";
import {
  Bell,
  ClipboardList,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Star,
  UserRound,
  UsersRound,
  X,
} from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import { CitySelector } from "@/components/rides/CitySelector";
import { RouteMapPreview } from "@/components/rides/RouteMapPreview";
import { SeatsCounter } from "@/components/rides/SeatsCounter";
import { SegmentedOptions } from "@/components/rides/SegmentedOptions";
import { VehicleSeatMap } from "@/components/rides/VehicleSeatMap";
import { CityId, getCityById } from "@/data/cities";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  PassengerRideRequest,
  RideDocument,
  createBookingForRide,
  getFirebaseErrorDetails,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  publishPassengerRideRequest,
  subscribeToActiveRides,
  subscribeToRouteRides,
} from "@/services/firebase";

type DateMode = "today" | "tomorrow" | "custom";

const pad = (value: number) => String(value).padStart(2, "0");
const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const today = () => toDateInput(new Date());
const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toDateInput(date);
};

export default function PassengerHomeScreen() {
  const { i18n, t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const [departureCityId, setDepartureCityId] = useState<CityId>("casablanca");
  const [destinationCityId, setDestinationCityId] = useState<CityId>("rabat");
  const [searchedRoute, setSearchedRoute] = useState({
    departureCityId: "casablanca" as CityId,
    destinationCityId: "rabat" as CityId,
  });
  const [hasSearched, setHasSearched] = useState(false);
  const [searchDateMode, setSearchDateMode] = useState<DateMode>("today");
  const [searchCustomDate, setSearchCustomDate] = useState(today());
  const [searchHour, setSearchHour] = useState("");
  const [searchMinute, setSearchMinute] = useState("");
  const [rides, setRides] = useState<RideDocument[]>([]);
  const [selectedRide, setSelectedRide] = useState<RideDocument | null>(null);
  const [isPublishingRequest, setIsPublishingRequest] = useState(false);
  const [requestDepartureCityId, setRequestDepartureCityId] = useState<CityId>("casablanca");
  const [requestDestinationCityId, setRequestDestinationCityId] = useState<CityId>("rabat");
  const [requestSeats, setRequestSeats] = useState(1);
  const [requestDateMode, setRequestDateMode] = useState<DateMode>("today");
  const [requestCustomDate, setRequestCustomDate] = useState(today());
  const [requests, setRequests] = useState<PassengerRideRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [selectedBookingSeats, setSelectedBookingSeats] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [bookingMessage, setBookingMessage] = useState<string | null>(null);

  const translateCity = (cityId: CityId, language = i18n.language) =>
    t(`cities.${cityId}`, { lng: language });
  const completeCity = (city: RideDocument["departureCity"] | undefined, cityId: CityId): RideDocument["departureCity"] => {
    const fallbackCity = getCityById(cityId)!;

    return {
      ...fallbackCity,
      ...city,
      id: city?.id ?? cityId,
      coordinates: city?.coordinates ?? fallbackCity.coordinates,
      name: {
        en: city?.name?.en ?? translateCity(cityId, "en"),
        fr: city?.name?.fr ?? translateCity(cityId, "fr"),
        ar: city?.name?.ar ?? translateCity(cityId, "ar"),
      },
    };
  };

  const departure = getCityById(departureCityId)!;
  const destination = getCityById(destinationCityId)!;
  const requestDeparture = getCityById(requestDepartureCityId)!;
  const requestDestination = getCityById(requestDestinationCityId)!;
  const requestTravelDate =
    requestDateMode === "today"
      ? today()
      : requestDateMode === "tomorrow"
        ? tomorrow()
        : requestCustomDate;
  const searchTravelDate =
    searchDateMode === "today"
      ? today()
      : searchDateMode === "tomorrow"
        ? tomorrow()
        : searchCustomDate;
  const searchTravelTime = searchHour && searchMinute ? `${pad(Number(searchHour))}:${pad(Number(searchMinute))}` : null;
  const getRouteMatch = (ride: RideDocument) => {
    const exact =
      ride.departureCityId === searchedRoute.departureCityId &&
      ride.destinationCityId === searchedRoute.destinationCityId;
    const nearby =
      ride.departureCityId === searchedRoute.departureCityId ||
      ride.destinationCityId === searchedRoute.destinationCityId;

    return exact ? "exact" : nearby ? "near" : "open";
  };

  const createMockRide = (
    fromCityId: CityId,
    toCityId: CityId,
    driverName: string,
    travelTime: string,
    availableSeats: number,
    timeFlexibility: RideDocument["timeFlexibility"],
    travelDate = today(),
  ): RideDocument => {
    const fromCity = getCityById(fromCityId)!;
    const toCity = getCityById(toCityId)!;

    return {
      id: `mock-passenger-feed-${fromCityId}-${toCityId}`,
      driverId: "mock-driver",
      driverName,
      driverRating: 4.8,
      departureCity: {
        ...fromCity,
        name: {
          en: translateCity(fromCityId, "en"),
          fr: translateCity(fromCityId, "fr"),
          ar: translateCity(fromCityId, "ar"),
        },
      },
      destinationCity: {
        ...toCity,
        name: {
          en: translateCity(toCityId, "en"),
          fr: translateCity(toCityId, "fr"),
          ar: translateCity(toCityId, "ar"),
        },
      },
      departureCityId: fromCityId,
      destinationCityId: toCityId,
      availableSeats,
      initialSeats: 4,
      travelDate,
      travelTime,
      timeFlexibility,
      status: "active",
      bookingCount: 1,
    };
  };

  const demoRides = useMemo(
    () => [
      createMockRide("casablanca", "rabat", "Yassine A.", "08:30", 2, "flexible"),
      createMockRide("rabat", "tangier", "Imane R.", "10:00", 3, "fixed"),
      createMockRide("marrakech", "casablanca", "Karim B.", "14:15", 1, "flexible", tomorrow()),
      createMockRide("fes", "meknes", "Nadia L.", "17:00", 3, "fixed", tomorrow()),
    ],
    [i18n.language],
  );
  const feedRides = useMemo(() => {
    const mergedRides = [...rides];

    demoRides.forEach((demoRide) => {
      const alreadyExists = mergedRides.some(
        (ride) =>
          ride.departureCityId === demoRide.departureCityId &&
          ride.destinationCityId === demoRide.destinationCityId &&
          ride.driverName === demoRide.driverName,
      );

      if (!alreadyExists) {
        mergedRides.push(demoRide);
      }
    });

    return mergedRides;
  }, [demoRides, rides]);
  const visibleRides = feedRides.filter((ride) => {
    if (hasSearched && getRouteMatch(ride) === "open") {
      return false;
    }

    if (hasSearched && ride.travelDate !== searchTravelDate) {
      return false;
    }

    if (searchTravelTime && ride.travelTime < searchTravelTime) {
      return false;
    }

    return true;
  });

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setMessage(null);
      setRides(demoRides);
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const subscription = hasSearched
        ? subscribeToRouteRides(
            searchedRoute.departureCityId,
            searchedRoute.destinationCityId,
            (nextRides) => {
              setRides(
                nextRides.map((ride) => ({
                  ...ride,
                  departureCity: completeCity(ride.departureCity, ride.departureCityId),
                  destinationCity: completeCity(ride.destinationCity, ride.destinationCityId),
                })),
              );
              setIsLoading(false);
              setMessage(null);
            },
            () => {
              setIsLoading(false);
              setMessage(t("errors.generic"));
            },
          )
        : subscribeToActiveRides(
        (nextRides) => {
          setRides(
            nextRides.map((ride) => ({
              ...ride,
              departureCity: completeCity(ride.departureCity, ride.departureCityId),
              destinationCity: completeCity(ride.destinationCity, ride.destinationCityId),
            })),
          );
          setIsLoading(false);
          setMessage(null);
        },
        () => {
          setIsLoading(false);
          setMessage(t("errors.generic"));
        },
      );

      return subscription;
    } catch {
      setIsLoading(false);
      setMessage(t("errors.generic"));
      return undefined;
    }
  }, [demoRides, hasSearched, searchedRoute, t]);

  useEffect(() => {
    setSelectedSeatIds([]);
    setSelectedBookingSeats(0);
    setBookingMessage(null);
  }, [selectedRide?.id]);

  const handleSearch = () => {
    if (departureCityId === destinationCityId) {
      setMessage(t("errors.sameCity"));
      return;
    }

    setSearchedRoute({ departureCityId, destinationCityId });
    setHasSearched(true);
  };

  const createMockRequest = (): PassengerRideRequest => ({
    id: `mock-request-${Date.now()}`,
    passengerId: "mock-passenger",
    passengerName: "Mchiina Passenger",
    passengerProfession: null,
    departureCityId: requestDepartureCityId,
    destinationCityId: requestDestinationCityId,
    departureCity: {
      ...requestDeparture,
      name: {
        en: translateCity(requestDepartureCityId, "en"),
        fr: translateCity(requestDepartureCityId, "fr"),
        ar: translateCity(requestDepartureCityId, "ar"),
      },
    },
    destinationCity: {
      ...requestDestination,
      name: {
        en: translateCity(requestDestinationCityId, "en"),
        fr: translateCity(requestDestinationCityId, "fr"),
        ar: translateCity(requestDestinationCityId, "ar"),
      },
    },
    seatsNeeded: requestSeats,
    travelDate: requestTravelDate,
    status: "active",
  });

  const completeLocalRequestPublish = () => {
    setRequests((currentRequests) => [createMockRequest(), ...currentRequests]);
    setRequestDepartureCityId("casablanca");
    setRequestDestinationCityId("rabat");
    setRequestSeats(1);
    setRequestDateMode("today");
    setRequestCustomDate(today());
    setMessage(t("passenger.requestPublished"));
    setIsPublishingRequest(false);
  };

  const handlePublishRequest = async () => {
    setMessage(null);

    if (requestDepartureCityId === requestDestinationCityId) {
      setMessage(t("errors.sameCity"));
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(requestTravelDate)) {
      setMessage(t("errors.invalidDate"));
      return;
    }

    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      console.log("Attempting Firestore Write: passengerRequests skipped", {
        isFirebaseConfigured,
        isFirebaseMockConfig,
        reason: "mock-or-missing-config",
      });
      completeLocalRequestPublish();
      return;
    }

    try {
      console.log("Attempting Firestore Write: passengerRequests", {
        departureCityId: requestDepartureCityId,
        destinationCityId: requestDestinationCityId,
        seatsNeeded: requestSeats,
        travelDate: requestTravelDate,
      });
      await publishPassengerRideRequest({
        departureCityId: requestDepartureCityId,
        destinationCityId: requestDestinationCityId,
        seatsNeeded: requestSeats,
        travelDate: requestTravelDate,
        translateCity,
      });
      completeLocalRequestPublish();
    } catch (error) {
      console.error("Firestore Write Failed: passengerRequests", getFirebaseErrorDetails(error));
      completeLocalRequestPublish();
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedRide) {
      return;
    }

    if (!isFirebaseConfigured || isFirebaseMockConfig || selectedRide.id.startsWith("mock-")) {
      setBookingMessage(t("passenger.bookingConfirmed"));
      setSelectedRide(null);
      router.push(`/chat/mock-${selectedRide.id}`);
      return;
    }

    setIsBooking(true);
    setBookingMessage(null);

    try {
      const { chatId } = await createBookingForRide(selectedRide, selectedBookingSeats || 1);
      setSelectedRide(null);
      router.push(`/chat/${chatId}`);
    } catch {
      setBookingMessage(t("errors.generic"));
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView className="flex-1" contentContainerClassName="px-6 py-6">
        <View className="rounded-[30px] border border-emerald-100 bg-white p-6 shadow-premium">
          <View className={`items-center justify-between gap-4 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            <View className="min-w-0 flex-1">
              <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
                {t("passenger.findRide")}
              </Text>
              <Text className={`mt-2 text-3xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                {t("passenger.ridesAvailable")}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              className={`items-center gap-2 rounded-3xl bg-indigo-600 px-4 py-4 ${
                isRtl ? "flex-row-reverse" : "flex-row"
              }`}
              onPress={() => setIsPublishingRequest(true)}
            >
              <Plus color="#FFFFFF" size={19} strokeWidth={3} />
              <Text className="text-sm font-black text-white">{t("passenger.publishRequest")}</Text>
            </Pressable>
          </View>
          <View className={`mt-5 gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
            <Pressable className="flex-1 rounded-3xl bg-emerald-50 px-3 py-3" onPress={() => router.push("/profile")}>
              <View className="items-center gap-2">
                <UserRound color="#047857" size={18} />
                <Text className="text-center text-xs font-black text-emerald-900">{t("profile.title")}</Text>
              </View>
            </Pressable>
            <Pressable className="flex-1 rounded-3xl bg-indigo-50 px-3 py-3" onPress={() => router.push("/bookings")}>
              <View className="items-center gap-2">
                <ClipboardList color="#4F46E5" size={18} />
                <Text className="text-center text-xs font-black text-indigo-600">{t("bookings.title")}</Text>
              </View>
            </Pressable>
            <Pressable className="flex-1 rounded-3xl bg-emerald-50 px-3 py-3" onPress={() => router.push("/notifications")}>
              <View className="items-center gap-2">
                <Bell color="#047857" size={18} />
                <Text className="text-center text-xs font-black text-emerald-900">{t("notifications.title")}</Text>
              </View>
            </Pressable>
            <Pressable className="flex-1 rounded-3xl bg-indigo-50 px-3 py-3" onPress={() => router.push("/admin")}>
              <View className="items-center gap-2">
                <ShieldCheck color="#4F46E5" size={18} />
                <Text className="text-center text-xs font-black text-indigo-600">{t("admin.title")}</Text>
              </View>
            </Pressable>
          </View>
          <View className="mt-5 gap-4">
            <CitySelector
              isRtl={isRtl}
              label={t("passenger.departureFilter")}
              onChange={setDepartureCityId}
              translateCity={translateCity}
              value={departureCityId}
            />
            <CitySelector
              isRtl={isRtl}
              label={t("passenger.destinationFilter")}
              onChange={setDestinationCityId}
              translateCity={translateCity}
              value={destinationCityId}
            />
            <Text className={`text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("passenger.routePreview")}
            </Text>
            <RouteMapPreview
              departure={departure}
              departureLabel={translateCity(departureCityId)}
              destination={destination}
              destinationLabel={translateCity(destinationCityId)}
            />
            <View className="gap-3">
              <Text className={`text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                {t("search.dateTime")}
              </Text>
              <SegmentedOptions
                onChange={setSearchDateMode}
                options={[
                  { label: t("common.today"), value: "today" },
                  { label: t("common.tomorrow"), value: "tomorrow" },
                  { label: t("common.selectDate"), value: "custom" },
                ]}
                value={searchDateMode}
              />
              {searchDateMode === "custom" ? (
                <TextInput
                  className={`rounded-3xl border border-emerald-100 bg-emerald-50/40 px-4 py-4 font-bold text-ink ${
                    isRtl ? "text-right" : "text-left"
                  }`}
                  onChangeText={setSearchCustomDate}
                  placeholder={t("driver.customDatePlaceholder")}
                  placeholderTextColor="#8EA19A"
                  value={searchCustomDate}
                />
              ) : null}
              <View className={`gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                <TextInput
                  className="flex-1 rounded-3xl border border-emerald-100 bg-white px-4 py-4 text-center text-lg font-black text-indigo-600"
                  keyboardType="number-pad"
                  maxLength={2}
                  onChangeText={setSearchHour}
                  placeholder={t("driver.hour")}
                  placeholderTextColor="#8EA19A"
                  value={searchHour}
                />
                <TextInput
                  className="flex-1 rounded-3xl border border-emerald-100 bg-white px-4 py-4 text-center text-lg font-black text-indigo-600"
                  keyboardType="number-pad"
                  maxLength={2}
                  onChangeText={setSearchMinute}
                  placeholder={t("driver.minute")}
                  placeholderTextColor="#8EA19A"
                  value={searchMinute}
                />
              </View>
            </View>
            {message && !rides.length ? (
              <Text className={`rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-500 ${isRtl ? "text-right" : "text-left"}`}>
                {message}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              className={`h-16 items-center justify-center gap-3 rounded-3xl bg-emerald-900 px-5 shadow-premium ${
                isRtl ? "flex-row-reverse" : "flex-row"
              }`}
              onPress={handleSearch}
            >
              {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Search color="#FFFFFF" size={21} />}
              <Text className="text-lg font-black text-white">{t("common.search")}</Text>
            </Pressable>
          </View>
        </View>

        <View className="mt-5 gap-4">
          {visibleRides.map((ride) => {
            const from = ride.departureCity.name[i18n.language as "en" | "fr" | "ar"] ?? ride.departureCity.name.en;
            const to = ride.destinationCity.name[i18n.language as "en" | "fr" | "ar"] ?? ride.destinationCity.name.en;
            const routeMatch = getRouteMatch(ride);

            return (
              <Pressable accessibilityRole="button" key={ride.id} onPress={() => setSelectedRide(ride)}>
                <View className="rounded-[28px] border border-emerald-100 bg-white p-5 shadow-premium">
                  <View className={`items-start justify-between gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                    <View className="min-w-0 flex-1">
                      <Text className={`text-xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                        {ride.driverName}
                      </Text>
                      <Text className={`mt-2 text-base font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                        {from} → {to}
                      </Text>
                    </View>
                    <View className={`items-center gap-1 rounded-full bg-indigo-50 px-3 py-2 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                      <Star color="#4F46E5" fill="#4F46E5" size={14} />
                      <Text className="text-xs font-black text-indigo-600">{ride.driverRating || "New"}</Text>
                    </View>
                  </View>
                  <View className={`mt-4 gap-2 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                    {hasSearched ? (
                      <Text
                        className={`rounded-full px-3 py-2 text-xs font-black ${
                          routeMatch === "exact"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-indigo-50 text-indigo-600"
                        }`}
                      >
                        {routeMatch === "exact"
                          ? t("search.exactMatch", { defaultValue: "Exact match" })
                          : t("search.nearMatch", { defaultValue: "Nearby route" })}
                      </Text>
                    ) : null}
                    <Text className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">
                      {ride.travelDate} · {ride.travelTime}
                    </Text>
                    <Text className="rounded-full bg-amber-100 px-3 py-2 text-xs font-black text-amber-500">
                      {ride.timeFlexibility === "flexible" ? t("driver.flexible") : t("driver.fixed")}
                    </Text>
                  </View>
                  <View className={`mt-4 items-center gap-2 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                    <UsersRound color="#047857" size={17} />
                    <Text className="text-sm font-black text-emerald-900">
                      {ride.availableSeats} {t("passenger.seatsLeft")}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
          {!visibleRides.length ? (
            <Text className="rounded-[26px] border border-emerald-100 bg-white p-5 text-center font-bold text-muted shadow-premium">
              {t("errors.noRidesFound")}
            </Text>
          ) : null}
        </View>

        {requests.length ? (
          <View className="mt-5 gap-3">
            <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("passenger.myRequests")}
            </Text>
            {requests.map((request) => (
              <View className="rounded-[26px] border border-emerald-100 bg-white p-5 shadow-premium" key={request.id}>
                <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                  {request.departureCity.name[i18n.language as "en" | "fr" | "ar"] ?? request.departureCity.name.en} →{" "}
                  {request.destinationCity.name[i18n.language as "en" | "fr" | "ar"] ?? request.destinationCity.name.en}
                </Text>
                <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                  {request.travelDate} · {request.seatsNeeded} {t("passenger.seatsNeeded")}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <Modal animationType="slide" transparent visible={isPublishingRequest} onRequestClose={() => setIsPublishingRequest(false)}>
        <View className="flex-1 justify-end bg-black/35">
          <ScrollView className="max-h-[86%] rounded-t-[34px] bg-white" contentContainerClassName="gap-5 p-6">
            <View className={`items-center justify-between ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              <Text className="text-2xl font-black text-emerald-900">{t("passenger.publishRequest")}</Text>
              <Pressable
                accessibilityRole="button"
                className="h-10 w-10 items-center justify-center rounded-full bg-emerald-50"
                onPress={() => setIsPublishingRequest(false)}
              >
                <X color="#047857" size={20} strokeWidth={3} />
              </Pressable>
            </View>
            <CitySelector
              isRtl={isRtl}
              label={t("passenger.departureFilter")}
              onChange={setRequestDepartureCityId}
              translateCity={translateCity}
              value={requestDepartureCityId}
            />
            <CitySelector
              isRtl={isRtl}
              label={t("passenger.destinationFilter")}
              onChange={setRequestDestinationCityId}
              translateCity={translateCity}
              value={requestDestinationCityId}
            />
            <RouteMapPreview
              departure={requestDeparture}
              departureLabel={translateCity(requestDepartureCityId)}
              destination={requestDestination}
              destinationLabel={translateCity(requestDestinationCityId)}
            />
            <SeatsCounter label={t("passenger.seatsNeeded")} onChange={setRequestSeats} value={requestSeats} />
            <View className="gap-3">
              <Text className={`text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                {t("driver.travelDate")}
              </Text>
              <SegmentedOptions
                onChange={setRequestDateMode}
                options={[
                  { label: t("common.today"), value: "today" },
                  { label: t("common.tomorrow"), value: "tomorrow" },
                  { label: t("common.selectDate"), value: "custom" },
                ]}
                value={requestDateMode}
              />
              {requestDateMode === "custom" ? (
                <TextInput
                  className={`rounded-3xl border border-emerald-100 bg-emerald-50/40 px-4 py-4 font-bold text-ink ${
                    isRtl ? "text-right" : "text-left"
                  }`}
                  onChangeText={setRequestCustomDate}
                  placeholder={t("driver.customDatePlaceholder")}
                  placeholderTextColor="#8EA19A"
                  value={requestCustomDate}
                />
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              className={`h-16 items-center justify-center gap-3 rounded-3xl bg-emerald-900 px-5 ${
                isRtl ? "flex-row-reverse" : "flex-row"
              }`}
              onPress={handlePublishRequest}
            >
              <Plus color="#FFFFFF" size={21} strokeWidth={3} />
              <Text className="text-lg font-black text-white">{t("common.publish")}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      <Modal animationType="slide" transparent visible={Boolean(selectedRide)} onRequestClose={() => setSelectedRide(null)}>
        <View className="flex-1 justify-end bg-black/35">
          <View className="rounded-t-[34px] bg-white p-6 shadow-premium">
            <View className={`items-center justify-between ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              <Text className="text-2xl font-black text-emerald-900">{t("passenger.confirmBooking")}</Text>
              <Pressable
                accessibilityRole="button"
                className="h-10 w-10 items-center justify-center rounded-full bg-emerald-50"
                onPress={() => setSelectedRide(null)}
              >
                <X color="#047857" size={20} strokeWidth={3} />
              </Pressable>
            </View>
            <Text className={`mt-3 text-base leading-7 text-muted ${isRtl ? "text-right" : "text-left"}`}>
              {t("passenger.bookingHint")}
            </Text>
            <View className="mt-5 rounded-3xl bg-emerald-50 p-4">
              <Text className={`text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                {selectedRide?.driverName}
              </Text>
              <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                {selectedRide?.travelDate} · {selectedRide?.travelTime}
              </Text>
            </View>
            <VehicleSeatMap
              isRtl={isRtl}
              onSelectionChange={setSelectedBookingSeats}
              selectedSeatIds={selectedSeatIds}
              setSelectedSeatIds={setSelectedSeatIds}
            />
            <Text className={`mt-3 text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {selectedBookingSeats} {t("common.seats")}
            </Text>
            {bookingMessage ? (
              <Text className={`mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-500 ${isRtl ? "text-right" : "text-left"}`}>
                {bookingMessage}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              className={`mt-5 h-16 items-center justify-center gap-3 rounded-3xl bg-emerald-900 px-5 ${
                isRtl ? "flex-row-reverse" : "flex-row"
              }`}
              disabled={isBooking}
              onPress={handleConfirmBooking}
            >
              {isBooking ? <ActivityIndicator color="#FFFFFF" /> : <UsersRound color="#FFFFFF" size={21} />}
              <Text className="text-lg font-black text-white">{t("passenger.confirmBooking")}</Text>
            </Pressable>
            <View className={`mt-3 gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              <Pressable className="flex-1 rounded-3xl bg-emerald-50 px-4 py-4">
                <View className="items-center gap-2">
                  <Phone color="#047857" size={20} />
                  <Text className="font-black text-emerald-900">{t("passenger.call")}</Text>
                </View>
              </Pressable>
              <Pressable className="flex-1 rounded-3xl bg-indigo-50 px-4 py-4">
                <View className="items-center gap-2">
                  <MessageCircle color="#4F46E5" size={20} />
                  <Text className="font-black text-indigo-600">{t("passenger.chat")}</Text>
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
