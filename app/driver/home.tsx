import * as Linking from "expo-linking";
import { router } from "expo-router";
import { Bell, CarFront, Check, ClipboardList, MessageCircle, Plus, ShieldCheck, UserRound, X } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AppShell } from "@/components/layout/AppShell";
import { CitySelector } from "@/components/rides/CitySelector";
import { RouteMapPreview } from "@/components/rides/RouteMapPreview";
import { SeatsCounter } from "@/components/rides/SeatsCounter";
import { SegmentedOptions } from "@/components/rides/SegmentedOptions";
import { CityId, getCityById } from "@/data/cities";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  RideDocument,
  BookingDocument,
  PassengerRideRequest,
  RideFlexibility,
  getFirebaseErrorDetails,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  publishRide,
  subscribeToPassengerRideRequests,
  subscribeToDriverBookings,
  subscribeToDriverRides,
  updateBookingStatus,
} from "@/services/firebase";

type DateMode = "today" | "tomorrow" | "custom";
type DashboardTab = "rides" | "requests";

const pad = (value: number) => String(value).padStart(2, "0");
const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const today = () => toDateInput(new Date());
const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toDateInput(date);
};

const estimateDistanceKm = (
  from: NonNullable<ReturnType<typeof getCityById>>,
  to: NonNullable<ReturnType<typeof getCityById>>,
) => {
  const earthRadiusKm = 6371;
  const latDelta = ((to.coordinates.lat - from.coordinates.lat) * Math.PI) / 180;
  const lngDelta = ((to.coordinates.lng - from.coordinates.lng) * Math.PI) / 180;
  const fromLat = (from.coordinates.lat * Math.PI) / 180;
  const toLat = (to.coordinates.lat * Math.PI) / 180;
  const haversine =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(fromLat) * Math.cos(toLat) * Math.sin(lngDelta / 2) ** 2;

  return Math.round(earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine)) * 1.18);
};

const estimateFareRange = (distanceKm: number) => {
  const low = Math.max(25, Math.round((distanceKm * 0.28) / 5) * 5);
  const high = Math.max(low + 15, Math.round((distanceKm * 0.38) / 5) * 5);

  return { low, high };
};

export default function DriverHomeScreen() {
  const { i18n, t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const [isCreating, setIsCreating] = useState(false);
  const [activeDashboardTab, setActiveDashboardTab] = useState<DashboardTab>("requests");
  const [departureCityId, setDepartureCityId] = useState<CityId>("casablanca");
  const [destinationCityId, setDestinationCityId] = useState<CityId>("rabat");
  const [requestFilterFrom, setRequestFilterFrom] = useState<CityId>("casablanca");
  const [requestFilterTo, setRequestFilterTo] = useState<CityId>("rabat");
  const [hasRequestFilter, setHasRequestFilter] = useState(false);
  const [seats, setSeats] = useState(3);
  const [dateMode, setDateMode] = useState<DateMode>("today");
  const [customDate, setCustomDate] = useState(today());
  const [hour, setHour] = useState("08");
  const [minute, setMinute] = useState("30");
  const [manualPrice, setManualPrice] = useState("");
  const [flexibility, setFlexibility] = useState<RideFlexibility>("flexible");
  const [rides, setRides] = useState<RideDocument[]>([]);
  const [bookings, setBookings] = useState<BookingDocument[]>([]);
  const [livePassengerRequests, setLivePassengerRequests] = useState<PassengerRideRequest[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const translateCity = (cityId: CityId, language = i18n.language) =>
    t(`cities.${cityId}`, { lng: language });
  const cityLabel = (
    city:
      | RideDocument["departureCity"]
      | PassengerRideRequest["departureCity"]
      | undefined,
    cityId: CityId,
  ) => city?.name?.[i18n.language as "en" | "fr" | "ar"] ?? city?.name?.en ?? translateCity(cityId);
  const completeCity = (
    city:
      | RideDocument["departureCity"]
      | PassengerRideRequest["departureCity"]
      | undefined,
    cityId: CityId,
  ): RideDocument["departureCity"] => {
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
  const requestFilterDeparture = getCityById(requestFilterFrom)!;
  const requestFilterDestination = getCityById(requestFilterTo)!;
  const travelDate = dateMode === "today" ? today() : dateMode === "tomorrow" ? tomorrow() : customDate;
  const travelTime = `${pad(Number(hour || 0))}:${pad(Number(minute || 0))}`;
  const estimatedDistanceKm = estimateDistanceKm(departure, destination);
  const fareRange = estimateFareRange(estimatedDistanceKm);
  const getRequestMatch = (request: PassengerRideRequest) => {
    const exact =
      request.departureCityId === requestFilterFrom &&
      request.destinationCityId === requestFilterTo;
    const nearby =
      request.departureCityId === requestFilterFrom ||
      request.destinationCityId === requestFilterTo;

    return exact ? "exact" : nearby ? "near" : "open";
  };

  const mockPassengerRequests = useMemo<PassengerRideRequest[]>(
    () => [
      {
        id: "mock-passenger-request-1",
        passengerId: "mock-passenger-1",
        passengerName: "Salma Benali",
        passengerProfession: "Student",
        departureCityId: "casablanca",
        destinationCityId: "rabat",
        departureCity: {
          ...getCityById("casablanca")!,
          name: {
            en: translateCity("casablanca", "en"),
            fr: translateCity("casablanca", "fr"),
            ar: translateCity("casablanca", "ar"),
          },
        },
        destinationCity: {
          ...getCityById("rabat")!,
          name: {
            en: translateCity("rabat", "en"),
            fr: translateCity("rabat", "fr"),
            ar: translateCity("rabat", "ar"),
          },
        },
        seatsNeeded: 1,
        travelDate: today(),
        status: "active",
      },
      {
        id: "mock-passenger-request-2",
        passengerId: "mock-passenger-2",
        passengerName: "Youssef El Idrissi",
        passengerProfession: "Engineer",
        departureCityId: "marrakech",
        destinationCityId: "casablanca",
        departureCity: {
          ...getCityById("marrakech")!,
          name: {
            en: translateCity("marrakech", "en"),
            fr: translateCity("marrakech", "fr"),
            ar: translateCity("marrakech", "ar"),
          },
        },
        destinationCity: {
          ...getCityById("casablanca")!,
          name: {
            en: translateCity("casablanca", "en"),
            fr: translateCity("casablanca", "fr"),
            ar: translateCity("casablanca", "ar"),
          },
        },
        seatsNeeded: 2,
        travelDate: tomorrow(),
        status: "active",
      },
      {
        id: "mock-passenger-request-3",
        passengerId: "mock-passenger-3",
        passengerName: "Amina Lazrak",
        passengerProfession: "Freelancer",
        departureCityId: "rabat",
        destinationCityId: "tangier",
        departureCity: {
          ...getCityById("rabat")!,
          name: {
            en: translateCity("rabat", "en"),
            fr: translateCity("rabat", "fr"),
            ar: translateCity("rabat", "ar"),
          },
        },
        destinationCity: {
          ...getCityById("tangier")!,
          name: {
            en: translateCity("tangier", "en"),
            fr: translateCity("tangier", "fr"),
            ar: translateCity("tangier", "ar"),
          },
        },
        seatsNeeded: 1,
        travelDate: today(),
        status: "active",
      },
      {
        id: "mock-passenger-request-4",
        passengerId: "mock-passenger-4",
        passengerName: "Omar Tazi",
        passengerProfession: "Student",
        departureCityId: "fes",
        destinationCityId: "meknes",
        departureCity: {
          ...getCityById("fes")!,
          name: {
            en: translateCity("fes", "en"),
            fr: translateCity("fes", "fr"),
            ar: translateCity("fes", "ar"),
          },
        },
        destinationCity: {
          ...getCityById("meknes")!,
          name: {
            en: translateCity("meknes", "en"),
            fr: translateCity("meknes", "fr"),
            ar: translateCity("meknes", "ar"),
          },
        },
        seatsNeeded: 2,
        travelDate: tomorrow(),
        status: "active",
      },
    ],
    [i18n.language],
  );

  const passengerRequests = useMemo(() => {
    const mergedRequests =
      isFirebaseConfigured && !isFirebaseMockConfig
        ? livePassengerRequests.map((request) => ({
            ...request,
            departureCity: completeCity(request.departureCity, request.departureCityId),
            destinationCity: completeCity(request.destinationCity, request.destinationCityId),
          }))
        : [];

    mockPassengerRequests.forEach((mockRequest) => {
      const alreadyExists = mergedRequests.some(
        (request) =>
          request.departureCityId === mockRequest.departureCityId &&
          request.destinationCityId === mockRequest.destinationCityId &&
          request.passengerName === mockRequest.passengerName,
      );

      if (!alreadyExists) {
        mergedRequests.push(mockRequest);
      }
    });

    return mergedRequests;
  }, [livePassengerRequests, mockPassengerRequests]);

  const filteredPassengerRequests = hasRequestFilter
    ? passengerRequests.filter(
        (request) => getRequestMatch(request) !== "open",
      )
    : passengerRequests;

  const createMockRide = (): RideDocument => ({
    id: `mock-ride-${Date.now()}`,
    driverId: "mock-driver",
    driverName: "Mchiina Driver",
    driverRating: 0,
    departureCity: {
      ...departure,
      name: {
        en: translateCity(departureCityId, "en"),
        fr: translateCity(departureCityId, "fr"),
        ar: translateCity(departureCityId, "ar"),
      },
    },
    destinationCity: {
      ...destination,
      name: {
        en: translateCity(destinationCityId, "en"),
        fr: translateCity(destinationCityId, "fr"),
        ar: translateCity(destinationCityId, "ar"),
      },
    },
    departureCityId,
    destinationCityId,
    availableSeats: seats,
    initialSeats: seats,
    travelDate,
    travelTime,
    timeFlexibility: flexibility,
    status: "active",
    bookingCount: 0,
  });

  const completeMockPublish = () => {
    setRides((currentRides) => [createMockRide(), ...currentRides]);
    setMessage(t("driver.ridePublished"));
    setIsCreating(false);
  };

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      return;
    }

    try {
      return subscribeToDriverRides(
        (nextRides) =>
          setRides(
            nextRides.map((ride) => ({
              ...ride,
              departureCity: completeCity(ride.departureCity, ride.departureCityId),
              destinationCity: completeCity(ride.destinationCity, ride.destinationCityId),
            })),
          ),
        (error) => {
          console.error("[Driver rides] subscription failed", getFirebaseErrorDetails(error));
          setMessage(t("errors.generic"));
        },
      );
    } catch {
      return undefined;
    }
  }, [t]);

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setLivePassengerRequests([]);
      return;
    }

    try {
      return subscribeToPassengerRideRequests(
        requestFilterFrom,
        requestFilterTo,
        setLivePassengerRequests,
        (error) => {
          console.error("[Driver passenger requests] subscription failed", getFirebaseErrorDetails(error));
          setMessage(t("errors.generic"));
        },
      );
    } catch {
      return undefined;
    }
  }, [requestFilterFrom, requestFilterTo, t]);

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      return;
    }

    try {
      return subscribeToDriverBookings(
        setBookings,
        (error) => {
          console.error("[Driver bookings] subscription failed", getFirebaseErrorDetails(error));
          setMessage(t("errors.generic"));
        },
      );
    } catch {
      return undefined;
    }
  }, [t]);

  const canPublish = useMemo(
    () => departureCityId !== destinationCityId && /^\d{4}-\d{2}-\d{2}$/.test(travelDate),
    [departureCityId, destinationCityId, travelDate],
  );

  const handlePublish = async () => {
    setMessage(null);

    if (departureCityId === destinationCityId) {
      setMessage(t("errors.sameCity"));
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
      setMessage(t("errors.invalidDate"));
      return;
    }

    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      completeMockPublish();
      return;
    }

    setIsPublishing(true);

    try {
      await publishRide({
        availableSeats: seats,
        departureCityId,
        destinationCityId,
        timeFlexibility: flexibility,
        travelDate,
        travelTime,
        translateCity,
      });
      setMessage(t("driver.ridePublished"));
      setIsCreating(false);
    } catch (error) {
      console.error("[Driver rides] publish failed", getFirebaseErrorDetails(error));
      completeMockPublish();
    } finally {
      setIsPublishing(false);
    }
  };

  const handleBookingStatus = async (bookingId: string, status: BookingDocument["status"]) => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setBookings((currentBookings) => currentBookings.filter((booking) => booking.id !== bookingId));
      setMessage(t(status === "accepted" ? "bookings.acceptedMessage" : "bookings.rejectedMessage"));
      return;
    }

    try {
      await updateBookingStatus(bookingId, status);
      setMessage(t(status === "accepted" ? "bookings.acceptedMessage" : "bookings.rejectedMessage"));
    } catch {
      setMessage(t("errors.generic"));
    }
  };

  return (
    <AppShell>
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="px-6 py-6">
      <View className="rounded-[30px] border border-emerald-100 bg-white p-6 shadow-premium">
        <View className={`items-center justify-between gap-4 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
          <View className="min-w-0 flex-1">
            <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
              {t("driver.inbox")}
            </Text>
            <Text className={`mt-2 text-3xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("driver.activeRides")}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            className={`items-center gap-2 rounded-3xl bg-emerald-900 px-4 py-4 ${
              isRtl ? "flex-row-reverse" : "flex-row"
            }`}
            onPress={() => setIsCreating((value) => !value)}
          >
            <Plus color="#FFFFFF" size={20} strokeWidth={3} />
            <Text className="text-sm font-black text-white">{t("driver.createRide")}</Text>
          </Pressable>
        </View>
      </View>

      <View className="mt-5 rounded-[28px] border border-emerald-100 bg-white p-3 shadow-premium">
        <View className={`mb-3 gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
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
        <SegmentedOptions
          onChange={setActiveDashboardTab}
          options={[
            { label: t("driver.myRides"), value: "rides" },
            { label: t("driver.passengerRequests"), value: "requests" },
          ]}
          value={activeDashboardTab}
        />
      </View>

      {activeDashboardTab === "rides" && isCreating ? (
        <View className="mt-5 gap-5 rounded-[30px] border border-emerald-100 bg-white p-5 shadow-premium">
          <CitySelector
            isRtl={isRtl}
            label={t("driver.departureCity")}
            onChange={setDepartureCityId}
            translateCity={translateCity}
            value={departureCityId}
          />
          <CitySelector
            isRtl={isRtl}
            label={t("driver.destinationCity")}
            onChange={setDestinationCityId}
            translateCity={translateCity}
            value={destinationCityId}
          />
          <RouteMapPreview
            departure={departure}
            departureLabel={translateCity(departureCityId)}
            destination={destination}
            destinationLabel={translateCity(destinationCityId)}
          />
          <View className="rounded-[28px] border border-indigo-100 bg-indigo-50 p-5">
            <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
              Tarif Recommandé
            </Text>
            <Text className={`mt-2 text-3xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {fareRange.low} DH - {fareRange.high} DH
            </Text>
            <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
              par place · ~{estimatedDistanceKm} km
            </Text>
            <TextInput
              className={`mt-4 rounded-3xl border border-indigo-100 bg-white px-4 py-4 font-black text-ink ${
                isRtl ? "text-right" : "text-left"
              }`}
              keyboardType="number-pad"
              onChangeText={setManualPrice}
              placeholder="Prix manuel par place"
              placeholderTextColor="#8EA19A"
              value={manualPrice}
            />
          </View>
          <SeatsCounter label={t("driver.availableSeats")} onChange={setSeats} value={seats} />

          <View className="gap-3">
            <Text className={`text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("driver.travelDate")}
            </Text>
            <SegmentedOptions
              onChange={setDateMode}
              options={[
                { label: t("common.today"), value: "today" },
                { label: t("common.tomorrow"), value: "tomorrow" },
                { label: t("common.selectDate"), value: "custom" },
              ]}
              value={dateMode}
            />
            {dateMode === "custom" ? (
              <TextInput
                className={`rounded-3xl border border-emerald-100 bg-emerald-50/40 px-4 py-4 font-bold text-ink ${
                  isRtl ? "text-right" : "text-left"
                }`}
                onChangeText={setCustomDate}
                placeholder={t("driver.customDatePlaceholder")}
                placeholderTextColor="#8EA19A"
                value={customDate}
              />
            ) : null}
          </View>

          <View className="gap-3">
            <Text className={`text-sm font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("driver.travelTime")}
            </Text>
            <View className={`gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              <TextInput
                className="flex-1 rounded-3xl border border-emerald-100 bg-white px-4 py-4 text-center text-lg font-black text-indigo-600"
                keyboardType="number-pad"
                maxLength={2}
                onChangeText={setHour}
                placeholder={t("driver.hour")}
                value={hour}
              />
              <TextInput
                className="flex-1 rounded-3xl border border-emerald-100 bg-white px-4 py-4 text-center text-lg font-black text-indigo-600"
                keyboardType="number-pad"
                maxLength={2}
                onChangeText={setMinute}
                placeholder={t("driver.minute")}
                value={minute}
              />
            </View>
            <SegmentedOptions
              onChange={setFlexibility}
              options={[
                { label: t("driver.flexible"), value: "flexible" },
                { label: t("driver.fixed"), value: "fixed" },
              ]}
              value={flexibility}
            />
          </View>

          {message ? (
            <Text className={`rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-500 ${isRtl ? "text-right" : "text-left"}`}>
              {message}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            className={`h-16 items-center justify-center gap-3 rounded-3xl px-5 shadow-premium ${
              canPublish ? "bg-emerald-900" : "bg-emerald-900/50"
            } ${isRtl ? "flex-row-reverse" : "flex-row"}`}
            disabled={isPublishing}
            onPress={handlePublish}
          >
            {isPublishing ? <ActivityIndicator color="#FFFFFF" /> : <CarFront color="#FFFFFF" size={20} />}
            <Text className="text-lg font-black text-white">{t("common.publish")}</Text>
          </Pressable>
        </View>
      ) : null}

      {activeDashboardTab === "rides" ? (
      <View className="mt-5 gap-3">
        {rides.length ? (
          rides.map((ride) => (
            <View className="rounded-[26px] border border-emerald-100 bg-white p-5 shadow-premium" key={ride.id}>
              <View className={`items-center justify-between gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                <Text className="text-lg font-black text-emerald-900">
                  {ride.departureCity.name[i18n.language as "en" | "fr" | "ar"] ?? ride.departureCity.name.en} →{" "}
                  {ride.destinationCity.name[i18n.language as "en" | "fr" | "ar"] ?? ride.destinationCity.name.en}
                </Text>
                <Text className="rounded-full bg-indigo-50 px-3 py-2 text-xs font-black text-indigo-600">
                  {ride.availableSeats} {t("common.seats")}
                </Text>
              </View>
              <Text className={`mt-3 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                {ride.travelDate} · {ride.travelTime} ·{" "}
                {ride.timeFlexibility === "flexible" ? t("driver.flexible") : t("driver.fixed")}
              </Text>
            </View>
          ))
        ) : (
          <Text className={`rounded-[26px] border border-emerald-100 bg-white p-5 text-center font-bold text-muted shadow-premium`}>
            {isFirebaseConfigured || isFirebaseMockConfig
              ? t("driver.noActiveRides")
              : t("errors.firebaseNotConfigured")}
          </Text>
        )}
      </View>
      ) : null}

      {activeDashboardTab === "requests" ? (
        <View className="mt-5 gap-5">
          <View className="gap-4 rounded-[30px] border border-emerald-100 bg-white p-5 shadow-premium">
            <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              {t("driver.passengerRequests")}
            </Text>
            <CitySelector
              isRtl={isRtl}
              label={t("passenger.departureFilter")}
              onChange={(cityId) => {
                setRequestFilterFrom(cityId);
                setHasRequestFilter(true);
              }}
              translateCity={translateCity}
              value={requestFilterFrom}
            />
            <CitySelector
              isRtl={isRtl}
              label={t("passenger.destinationFilter")}
              onChange={(cityId) => {
                setRequestFilterTo(cityId);
                setHasRequestFilter(true);
              }}
              translateCity={translateCity}
              value={requestFilterTo}
            />
            <RouteMapPreview
              departure={requestFilterDeparture}
              departureLabel={translateCity(requestFilterFrom)}
              destination={requestFilterDestination}
              destinationLabel={translateCity(requestFilterTo)}
            />
          </View>

          {filteredPassengerRequests.length ? (
            filteredPassengerRequests.map((request) => {
              const requestMatch = getRequestMatch(request);

              return (
              <View className="rounded-[28px] border border-emerald-100 bg-white p-5 shadow-premium" key={request.id}>
                <View className={`items-start justify-between gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                  <View className="min-w-0 flex-1">
                    <Text className={`text-xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                      {request.passengerName}
                    </Text>
                    <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                      {request.passengerProfession ?? t("auth.profession")}
                    </Text>
                  </View>
                  <Text className="rounded-full bg-indigo-50 px-3 py-2 text-xs font-black text-indigo-600">
                    {request.seatsNeeded} {t("passenger.seatsNeeded")}
                  </Text>
                </View>
                {hasRequestFilter ? (
                  <Text
                    className={`mt-4 self-start rounded-full px-3 py-2 text-xs font-black ${
                      requestMatch === "exact"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-indigo-50 text-indigo-600"
                    }`}
                  >
                    {requestMatch === "exact"
                      ? t("search.exactMatch", { defaultValue: "Match exact" })
                      : t("search.nearMatch", { defaultValue: "Trajet proche" })}
                  </Text>
                ) : null}
                <Text className={`mt-4 text-base font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                  {request.departureCity.name[i18n.language as "en" | "fr" | "ar"] ?? request.departureCity.name.en} →{" "}
                  {request.destinationCity.name[i18n.language as "en" | "fr" | "ar"] ?? request.destinationCity.name.en}
                </Text>
                <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                  {request.travelDate}
                </Text>
                <View className={`mt-4 gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                  <Pressable
                    accessibilityRole="button"
                    className="flex-1 rounded-3xl bg-emerald-900 px-4 py-4"
                    onPress={() => {
                      setDepartureCityId(request.departureCityId);
                      setDestinationCityId(request.destinationCityId);
                      setSeats(request.seatsNeeded);
                      setCustomDate(request.travelDate);
                      setDateMode("custom");
                      setActiveDashboardTab("rides");
                      setIsCreating(true);
                    }}
                  >
                    <Text className="text-center font-black text-white">{t("driver.proposeRide")}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    className="flex-1 rounded-3xl bg-indigo-600 px-4 py-4"
                    onPress={() => router.push(`/chat/mock-${request.id}`)}
                  >
                    <View className="items-center gap-2">
                      <MessageCircle color="#FFFFFF" size={18} />
                      <Text className="text-center font-black text-white">{t("driver.contact")}</Text>
                    </View>
                  </Pressable>
                </View>
              </View>
              );
            })
          ) : (
            <Text className="rounded-[26px] border border-emerald-100 bg-white p-5 text-center font-bold text-muted shadow-premium">
              {t("driver.noPassengerRequests")}
            </Text>
          )}
        </View>
      ) : null}

      {activeDashboardTab === "rides" ? (
      <View className="mt-5 gap-3">
        <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
          {t("driver.bookingUpdates")}
        </Text>
        {bookings.length ? (
          bookings.map((booking) => (
            <View className="rounded-[26px] border border-emerald-100 bg-white p-5 shadow-premium" key={booking.id}>
              <View className={`items-start justify-between gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                <View className="min-w-0 flex-1">
                  <Text className={`text-lg font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
                    {booking.passengerName}
                  </Text>
                  <Text className={`mt-2 text-sm font-bold text-muted ${isRtl ? "text-right" : "text-left"}`}>
                    {booking.passengerProfession ?? t("auth.profession")} · {booking.routeLabel}
                  </Text>
                </View>
                <Text className="rounded-full bg-amber-100 px-3 py-2 text-xs font-black text-amber-500">
                  {booking.status}
                </Text>
              </View>
              <View className={`mt-4 gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                <Pressable
                  accessibilityRole="button"
                  className="flex-1 rounded-3xl bg-emerald-900 px-4 py-4"
                  onPress={() => handleBookingStatus(booking.id, "accepted")}
                >
                  <View className="items-center gap-2">
                    <Check color="#FFFFFF" size={18} />
                    <Text className="text-center font-black text-white">{t("bookings.accept")}</Text>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  className="flex-1 rounded-3xl bg-rose-600 px-4 py-4"
                  onPress={() => handleBookingStatus(booking.id, "rejected")}
                >
                  <View className="items-center gap-2">
                    <X color="#FFFFFF" size={18} />
                    <Text className="text-center font-black text-white">{t("bookings.reject")}</Text>
                  </View>
                </Pressable>
              </View>
              <View className={`mt-3 gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                <Pressable
                  accessibilityRole="button"
                  className="flex-1 rounded-3xl bg-indigo-600 px-4 py-4"
                  onPress={() => router.push(`/chat/${booking.chatId}`)}
                >
                  <Text className="text-center font-black text-white">{t("passenger.chat")}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  className={`flex-1 rounded-3xl px-4 py-4 ${
                    booking.passengerPhone ? "bg-emerald-900" : "bg-emerald-900/40"
                  }`}
                  disabled={!booking.passengerPhone}
                  onPress={() => {
                    if (booking.passengerPhone) {
                      Linking.openURL(`tel:${booking.passengerPhone}`);
                    }
                  }}
                >
                  <Text className="text-center font-black text-white">{t("passenger.call")}</Text>
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <Text className="rounded-[26px] border border-emerald-100 bg-white p-5 text-center font-bold text-muted shadow-premium">
            {isFirebaseConfigured || isFirebaseMockConfig
              ? t("chat.noMessages")
              : t("errors.firebaseNotConfigured")}
          </Text>
        )}
      </View>
      ) : null}
    </ScrollView>
    </AppShell>
  );
}
