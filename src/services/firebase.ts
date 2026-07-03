import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  Auth,
  GoogleAuthProvider,
  Persistence,
  getAuth,
  initializeAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signOut,
} from "firebase/auth";
import {
  Firestore,
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { Platform } from "react-native";
import { GoogleSignin } from "@react-native-google-signin/google-signin";

import { CityId, getCityById } from "@/data/cities";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
};

const hasFirebaseConfig =
  Boolean(firebaseConfig.apiKey) &&
  Boolean(firebaseConfig.appId) &&
  Boolean(firebaseConfig.projectId);

const placeholderMarkers = ["YourPlaceholderKeyHere", "mchina-app-demo", "123456789012"];

export const isFirebaseMockConfig = Object.values(firebaseConfig).some((value) =>
  placeholderMarkers.some((marker) => value?.includes(marker)),
);

export const firebaseDebugInfo = {
  appId: firebaseConfig.appId,
  authDomain: firebaseConfig.authDomain,
  hasApiKey: Boolean(firebaseConfig.apiKey),
  hasConfig: hasFirebaseConfig,
  isMockConfig: isFirebaseMockConfig,
  projectId: firebaseConfig.projectId,
};

console.log("[Firebase config]", firebaseDebugInfo);

const app = hasFirebaseConfig
  ? getApps().length
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

type FirebaseAuthWithReactNativePersistence = typeof import("firebase/auth") & {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => unknown;
};

export function getFirebaseErrorDetails(error: unknown) {
  const firebaseError = error as {
    code?: unknown;
    message?: unknown;
    name?: unknown;
  };

  return {
    code: typeof firebaseError?.code === "string" ? firebaseError.code : null,
    message:
      typeof firebaseError?.message === "string"
        ? firebaseError.message
        : error instanceof Error
          ? error.message
          : String(error),
    name:
      typeof firebaseError?.name === "string"
        ? firebaseError.name
        : error instanceof Error
          ? error.name
          : "UnknownError",
    projectId: firebaseConfig.projectId,
  };
}

export function getFirebaseErrorMessageKey(error: unknown) {
  const { code, message } = getFirebaseErrorDetails(error);
  const normalizedMessage = message.toLowerCase();

  if (code === "auth/configuration-not-found" || code === "auth/admin-restricted-operation") {
    return "errors.firebaseAnonymousAuth";
  }

  if (
    code === "permission-denied" ||
    code === "auth/unauthorized-domain" ||
    normalizedMessage.includes("permission-denied") ||
    normalizedMessage.includes("missing or insufficient permissions")
  ) {
    return "errors.firebasePermissionDenied";
  }

  if (
    code === "auth/network-request-failed" ||
    code === "unavailable" ||
    normalizedMessage.includes("network")
  ) {
    return "errors.networkUnavailable";
  }

  if (normalizedMessage.includes("firebasenotconfigured")) {
    return "errors.firebaseNotConfigured";
  }

  return "errors.generic";
}

const getFirebaseAuth = (): Auth | null => {
  if (!app) {
    return null;
  }

  if (Platform.OS === "web") {
    return getAuth(app);
  }

  try {
    const authModule = require("firebase/auth") as FirebaseAuthWithReactNativePersistence;
    const persistence = authModule.getReactNativePersistence?.(AsyncStorage);

    if (persistence) {
      return initializeAuth(app, { persistence: persistence as Persistence });
    }

    return initializeAuth(app);
  } catch (error) {
    console.warn("[Firebase auth] Falling back to existing auth instance", getFirebaseErrorDetails(error));
    return getAuth(app);
  }
};

export const auth: Auth | null = getFirebaseAuth();
export const db: Firestore | null = app ? getFirestore(app) : null;
export const isFirebaseConfigured = hasFirebaseConfig;

export type UserRole = "driver" | "passenger";

export type AuthRoute = "/driver/home" | "/passenger/home" | null;

type BaseUserProfile = {
  fullName: string;
  preferredLanguage: string;
};

type PassengerProfile = BaseUserProfile & {
  phoneNumber: string;
  phoneMasked: string;
  profession: string;
  role: "passenger";
};

type DriverProfile = BaseUserProfile & {
  phoneNumber: string;
  phoneMasked: string;
  role: "driver";
};

export type RegistrationProfile = DriverProfile | PassengerProfile;

const googleWebClientId =
  "195797485623-m1qqnd7vs0fkqh1pmju1ugbu6pjaqn6a.apps.googleusercontent.com";

GoogleSignin.configure({
  webClientId: googleWebClientId,
  offlineAccess: false,
});

export type UserProfile = {
  id: string;
  email?: string | null;
  fullName: string;
  preferredLanguage: string;
  role: UserRole;
  phoneNumber: string | null;
  phoneMasked: string | null;
  profession: string | null;
  photoURL: string | null;
  isVerified: boolean;
  rating: number | null;
  totalRides: number;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type RideFlexibility = "flexible" | "fixed";

export type RideDocument = {
  id: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  departureCity: {
    id: CityId;
    name: {
      en: string;
      fr: string;
      ar: string;
    };
    coordinates: {
      lat: number;
      lng: number;
    };
  };
  destinationCity: {
    id: CityId;
    name: {
      en: string;
      fr: string;
      ar: string;
    };
    coordinates: {
      lat: number;
      lng: number;
    };
  };
  departureCityId: CityId;
  destinationCityId: CityId;
  availableSeats: number;
  initialSeats: number;
  travelDate: string;
  travelTime: string;
  timeFlexibility: RideFlexibility;
  status: "active" | "completed" | "cancelled";
  bookingCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type PublishRideInput = {
  availableSeats: number;
  departureCityId: CityId;
  destinationCityId: CityId;
  travelDate: string;
  travelTime: string;
  timeFlexibility: RideFlexibility;
  translateCity: (cityId: CityId, language: "en" | "fr" | "ar") => string;
};

export type BookingDocument = {
  id: string;
  rideId: string;
  driverId: string;
  passengerId: string;
  driverName: string;
  driverPhone?: string | null;
  driverPhoneMasked?: string | null;
  passengerName: string;
  passengerProfession: string | null;
  passengerPhone: string | null;
  passengerPhoneMasked: string | null;
  seatsBooked: number;
  status: "pending" | "accepted" | "rejected" | "cancelled" | "completed";
  chatId: string;
  routeLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type NotificationDocument = {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: "booking" | "message" | "rating" | "system";
  read: boolean;
  createdAt?: unknown;
};

export type ReportReason = "unsafe_behavior" | "fake_ride" | "harassment" | "spam" | "other";

export type ReportDocument = {
  id: string;
  reporterId: string;
  targetUserId: string | null;
  rideId: string | null;
  bookingId: string | null;
  reason: ReportReason;
  details: string;
  status: "open" | "reviewed" | "closed";
  createdAt?: unknown;
};

export type SubmitSafetyReportInput = {
  targetUserId?: string | null;
  rideId?: string | null;
  bookingId?: string | null;
  reason: ReportReason;
  details: string;
};

export type RatingDocument = {
  id: string;
  bookingId: string;
  rideId: string;
  reviewerId: string;
  targetUserId: string;
  rating: number;
  comment: string | null;
  createdAt?: unknown;
};

export type ChatDocument = {
  id: string;
  rideId: string;
  bookingId: string;
  driverId: string;
  passengerId: string;
  participantIds: string[];
  routeLabel: string;
  lastMessage: string;
  lastMessageAt?: unknown;
  unreadCount: Record<string, number>;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type ChatMessage = {
  id: string;
  chatId: string;
  senderId: string;
  senderRole: UserRole;
  type: "text" | "audio" | "location";
  text: string;
  duration?: string;
  location?: {
    latitude: number;
    longitude: number;
    accuracy?: number | null;
    mapsUrl: string;
  };
  readBy: string[];
  createdAt?: unknown;
};

export type PassengerRideRequest = {
  id: string;
  passengerId: string;
  passengerName: string;
  passengerProfession: string | null;
  departureCityId: CityId;
  destinationCityId: CityId;
  departureCity: RideDocument["departureCity"];
  destinationCity: RideDocument["destinationCity"];
  seatsNeeded: number;
  travelDate: string;
  status: "active" | "matched" | "cancelled";
  createdAt?: unknown;
};

export type PublishPassengerRideRequestInput = {
  departureCityId: CityId;
  destinationCityId: CityId;
  seatsNeeded: number;
  travelDate: string;
  translateCity: (cityId: CityId, language: "en" | "fr" | "ar") => string;
};

export const requireFirebase = () => {
  if (!auth || !db) {
    throw new Error("firebaseNotConfigured");
  }

  return { auth, db };
};

export const getOrCreateAuthUser = async () => {
  const { auth } = requireFirebase();

  if (auth.currentUser) {
    return auth.currentUser;
  }

  const credential = await signInAnonymously(auth);
  return credential.user;
};

export const signInWithGoogle = async () => {
  const { auth } = requireFirebase();

  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const signInResult = await GoogleSignin.signIn();
  const tokens = await GoogleSignin.getTokens();
  const idToken = tokens.idToken ?? signInResult.data?.idToken;

  if (!idToken) {
    throw new Error("googleMissingIdToken");
  }

  const credential = GoogleAuthProvider.credential(idToken);
  const userCredential = await signInWithCredential(auth, credential);
  return userCredential.user;
};

export const getCurrentAuthRoute = async (): Promise<AuthRoute> => {
  const user = auth?.currentUser;

  if (!user || !db) {
    return null;
  }

  const userSnapshot = await getDoc(doc(db, "users", user.uid));
  const role = userSnapshot.data()?.role;

  if (role === "driver") {
    return "/driver/home";
  }

  if (role === "passenger") {
    return "/passenger/home";
  }

  return null;
};

export const subscribeToAuthRoute = (
  onRoute: (route: AuthRoute, hasSession: boolean) => void,
  onError: (error: Error) => void,
) => {
  if (!auth || !db) {
    onRoute(null, false);
    return () => {};
  }

  return onAuthStateChanged(
    auth,
    async (user) => {
      if (!user) {
        onRoute(null, false);
        return;
      }

      try {
        const userSnapshot = await getDoc(doc(db, "users", user.uid));
        const role = userSnapshot.data()?.role;

        if (role === "driver") {
          onRoute("/driver/home", true);
          return;
        }

        if (role === "passenger") {
          onRoute("/passenger/home", true);
          return;
        }

        onRoute(null, true);
      } catch (error) {
        onError(error as Error);
      }
    },
    onError,
  );
};

export const saveUserProfile = async (profile: RegistrationProfile) => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();

  const baseProfile = {
    id: user.uid,
    email: user.email ?? null,
    fullName: profile.fullName,
    preferredLanguage: profile.preferredLanguage,
    photoURL: user.photoURL ?? null,
    role: profile.role,
    isVerified: false,
    rating: profile.role === "driver" ? 0 : null,
    totalRides: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const roleProfile =
    profile.role === "driver"
      ? {
          phoneMasked: profile.phoneMasked,
          phoneNumber: profile.phoneNumber,
          profession: null,
        }
      : {
          phoneMasked: profile.phoneMasked,
          phoneNumber: profile.phoneNumber,
          profession: profile.profession,
        };

  await setDoc(
    doc(db, "users", user.uid),
    {
      ...baseProfile,
      ...roleProfile,
    },
    { merge: true },
  );

  return user.uid;
};

export const getCurrentUserProfile = async (): Promise<UserProfile | null> => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const userSnapshot = await getDoc(doc(db, "users", user.uid));

  if (!userSnapshot.exists()) {
    return null;
  }

  return { id: userSnapshot.id, ...userSnapshot.data() } as UserProfile;
};

export const getUserProfileById = async (userId: string): Promise<UserProfile | null> => {
  const { db } = requireFirebase();
  const userSnapshot = await getDoc(doc(db, "users", userId));

  if (!userSnapshot.exists()) {
    return null;
  }

  return { id: userSnapshot.id, ...userSnapshot.data() } as UserProfile;
};

const notifyUsersByRole = async ({
  body,
  excludeUserId,
  role,
  title,
  type,
}: {
  body: string;
  excludeUserId?: string;
  role: UserRole;
  title: string;
  type: NotificationDocument["type"];
}) => {
  const { db } = requireFirebase();
  const usersSnapshot = await getDocs(query(collection(db, "users"), where("role", "==", role)));

  await Promise.all(
    usersSnapshot.docs
      .filter((userDoc) => userDoc.id !== excludeUserId)
      .map((userDoc) =>
        addDoc(collection(db, "notifications"), {
          userId: userDoc.id,
          title,
          body,
          type,
          read: false,
          createdAt: serverTimestamp(),
        }),
      ),
  );
};

export const subscribeToCurrentUserProfile = (
  onProfile: (profile: UserProfile | null) => void,
  onError: (error: Error) => void,
) => {
  const { auth, db } = requireFirebase();
  const userId = auth.currentUser?.uid;

  if (!userId) {
    onProfile(null);
    return () => {};
  }

  return onSnapshot(
    doc(db, "users", userId),
    (snapshot) => {
      onProfile(snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as UserProfile) : null);
    },
    onError,
  );
};

export const publishRide = async ({
  availableSeats,
  departureCityId,
  destinationCityId,
  travelDate,
  travelTime,
  timeFlexibility,
  translateCity,
}: PublishRideInput) => {
  console.log("[Firestore rides] starting write", {
    availableSeats,
    departureCityId,
    destinationCityId,
    hasConfig: isFirebaseConfigured,
    isMockConfig: isFirebaseMockConfig,
    projectId: firebaseConfig.projectId,
    travelDate,
    travelTime,
  });

  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const departureCity = getCityById(departureCityId);
  const destinationCity = getCityById(destinationCityId);

  if (!departureCity || !destinationCity) {
    throw new Error("invalidCity");
  }

  const userSnapshot = await getDoc(doc(db, "users", user.uid));
  const userData = userSnapshot.data();
  const driverName = typeof userData?.fullName === "string" ? userData.fullName : "Mchiina Driver";
  const driverRating = typeof userData?.rating === "number" ? userData.rating : 0;

  const ridePayload = {
    driverId: user.uid,
    driverName,
    driverRating,
    departureCity: {
      ...departureCity,
      name: {
        en: translateCity(departureCityId, "en"),
        fr: translateCity(departureCityId, "fr"),
        ar: translateCity(departureCityId, "ar"),
      },
    },
    destinationCity: {
      ...destinationCity,
      name: {
        en: translateCity(destinationCityId, "en"),
        fr: translateCity(destinationCityId, "fr"),
        ar: translateCity(destinationCityId, "ar"),
      },
    },
    departureCityId,
    destinationCityId,
    availableSeats,
    initialSeats: availableSeats,
    travelDate,
    travelTime,
    timeFlexibility,
    status: "active",
    bookingCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const rideRef = await addDoc(collection(db, "rides"), ridePayload);
  console.log("[Firestore rides] write success", {
    projectId: firebaseConfig.projectId,
    rideId: rideRef.id,
  });

  try {
    await notifyUsersByRole({
      body: `${driverName}: ${translateCity(departureCityId, "fr")} -> ${translateCity(destinationCityId, "fr")} at ${travelTime}`,
      excludeUserId: user.uid,
      role: "passenger",
      title: "New ride available",
      type: "booking",
    });
  } catch (error) {
    console.warn("[Firestore rides] notification fanout skipped", getFirebaseErrorDetails(error));
  }

  return rideRef.id;
};

export const subscribeToDriverRides = (
  onRides: (rides: RideDocument[]) => void,
  onError: (error: Error) => void,
) => {
  const { auth, db } = requireFirebase();
  const driverId = auth.currentUser?.uid;

  if (!driverId) {
    onRides([]);
    return () => {};
  }

  return onSnapshot(
    query(
      collection(db, "rides"),
      where("driverId", "==", driverId),
      where("status", "==", "active"),
      orderBy("createdAt", "desc"),
    ),
    (snapshot) => {
      onRides(snapshot.docs.map((rideDoc) => ({ id: rideDoc.id, ...rideDoc.data() }) as RideDocument));
    },
    onError,
  );
};

export const subscribeToRouteRides = (
  departureCityId: CityId,
  destinationCityId: CityId,
  onRides: (rides: RideDocument[]) => void,
  onError: (error: Error) => void,
) => {
  const { db } = requireFirebase();

  return onSnapshot(
    query(
      collection(db, "rides"),
      where("departureCityId", "==", departureCityId),
      where("destinationCityId", "==", destinationCityId),
      where("status", "==", "active"),
      orderBy("travelDate", "asc"),
    ),
    (snapshot) => {
      onRides(snapshot.docs.map((rideDoc) => ({ id: rideDoc.id, ...rideDoc.data() }) as RideDocument));
    },
    onError,
  );
};

export const subscribeToActiveRides = (
  onRides: (rides: RideDocument[]) => void,
  onError: (error: Error) => void,
) => {
  const { db } = requireFirebase();

  return onSnapshot(
    query(collection(db, "rides"), where("status", "==", "active")),
    (snapshot) => {
      const rides = snapshot.docs
        .map((rideDoc) => ({ id: rideDoc.id, ...rideDoc.data() }) as RideDocument)
        .sort((firstRide, secondRide) =>
          `${firstRide.travelDate} ${firstRide.travelTime}`.localeCompare(
            `${secondRide.travelDate} ${secondRide.travelTime}`,
          ),
        );

      onRides(rides);
    },
    onError,
  );
};

export const getRideById = async (rideId: string): Promise<RideDocument | null> => {
  const { db } = requireFirebase();
  const rideSnapshot = await getDoc(doc(db, "rides", rideId));

  if (!rideSnapshot.exists()) {
    return null;
  }

  return { id: rideSnapshot.id, ...rideSnapshot.data() } as RideDocument;
};

export const publishPassengerRideRequest = async ({
  departureCityId,
  destinationCityId,
  seatsNeeded,
  travelDate,
  translateCity,
}: PublishPassengerRideRequestInput) => {
  console.log("[Firestore passengerRequests] starting write", {
    departureCityId,
    destinationCityId,
    hasConfig: isFirebaseConfigured,
    isMockConfig: isFirebaseMockConfig,
    projectId: firebaseConfig.projectId,
    seatsNeeded,
    travelDate,
  });

  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const departureCity = getCityById(departureCityId);
  const destinationCity = getCityById(destinationCityId);

  if (!departureCity || !destinationCity) {
    throw new Error("invalidCity");
  }

  const userSnapshot = await getDoc(doc(db, "users", user.uid));
  const userData = userSnapshot.data();
  const passengerName =
    typeof userData?.fullName === "string" ? userData.fullName : "Mchiina Passenger";
  const passengerProfession =
    typeof userData?.profession === "string" ? userData.profession : null;

  const requestPayload = {
    passengerId: user.uid,
    passengerName,
    passengerProfession,
    departureCityId,
    destinationCityId,
    departureCity: {
      ...departureCity,
      name: {
        en: translateCity(departureCityId, "en"),
        fr: translateCity(departureCityId, "fr"),
        ar: translateCity(departureCityId, "ar"),
      },
    },
    destinationCity: {
      ...destinationCity,
      name: {
        en: translateCity(destinationCityId, "en"),
        fr: translateCity(destinationCityId, "fr"),
        ar: translateCity(destinationCityId, "ar"),
      },
    },
    seatsNeeded,
    travelDate,
    status: "active",
    createdAt: serverTimestamp(),
  };

  const requestRef = await addDoc(collection(db, "passengerRequests"), requestPayload);
  console.log("[Firestore passengerRequests] write success", {
    projectId: firebaseConfig.projectId,
    requestId: requestRef.id,
  });

  try {
    await notifyUsersByRole({
      body: `${passengerName}: ${translateCity(departureCityId, "fr")} -> ${translateCity(destinationCityId, "fr")} for ${seatsNeeded} seat(s)`,
      excludeUserId: user.uid,
      role: "driver",
      title: "New passenger request",
      type: "booking",
    });
  } catch (error) {
    console.warn("[Firestore passengerRequests] notification fanout skipped", getFirebaseErrorDetails(error));
  }

  return requestRef.id;
};

export const verifyFirebaseConnection = async () => {
  try {
    const { db } = requireFirebase();
    await getDoc(doc(db, "connection_tests", "MCHINA"));
    console.log("🟢 Firebase Connection Status: SUCCESS - Connected to project MCHINA!");
    return true;
  } catch (error) {
    console.error("🔴 Firebase Connection Status: FAILED", getFirebaseErrorDetails(error));
    return false;
  }
};

export const subscribeToPassengerRideRequests = (
  departureCityId: CityId,
  destinationCityId: CityId,
  onRequests: (requests: PassengerRideRequest[]) => void,
  onError: (error: Error) => void,
) => {
  const { db } = requireFirebase();

  return onSnapshot(
    query(
      collection(db, "passengerRequests"),
      where("departureCityId", "==", departureCityId),
      where("destinationCityId", "==", destinationCityId),
      where("status", "==", "active"),
      orderBy("createdAt", "desc"),
    ),
    (snapshot) => {
      onRequests(
        snapshot.docs.map(
          (requestDoc) =>
            ({ id: requestDoc.id, ...requestDoc.data() }) as PassengerRideRequest,
        ),
      );
    },
    onError,
  );
};

export const createBookingForRide = async (ride: RideDocument, seatsBooked = 1) => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const normalizedSeatsBooked = Math.max(1, Math.floor(seatsBooked));
  const passengerSnapshot = await getDoc(doc(db, "users", user.uid));
  const passenger = passengerSnapshot.data();
  const driverSnapshot = await getDoc(doc(db, "users", ride.driverId));
  const driver = driverSnapshot.data();
  const passengerName =
    typeof passenger?.fullName === "string" ? passenger.fullName : "Mchiina Passenger";
  const passengerProfession = typeof passenger?.profession === "string" ? passenger.profession : null;
  const passengerPhone = typeof passenger?.phoneNumber === "string" ? passenger.phoneNumber : null;
  const passengerPhoneMasked =
    typeof passenger?.phoneMasked === "string" ? passenger.phoneMasked : null;
  const driverPhone = typeof driver?.phoneNumber === "string" ? driver.phoneNumber : null;
  const driverPhoneMasked = typeof driver?.phoneMasked === "string" ? driver.phoneMasked : null;
  const bookingRef = doc(collection(db, "bookings"));
  const chatRef = doc(collection(db, "chats"));
  const rideRef = doc(db, "rides", ride.id);
  const routeLabel = `${ride.departureCity?.name?.en ?? ride.departureCityId} -> ${
    ride.destinationCity?.name?.en ?? ride.destinationCityId
  }`;

  await runTransaction(db, async (transaction) => {
    const rideSnapshot = await transaction.get(rideRef);
    const currentRide = rideSnapshot.data();
    const availableSeats =
      typeof currentRide?.availableSeats === "number" ? currentRide.availableSeats : 0;

    if (!rideSnapshot.exists() || availableSeats < normalizedSeatsBooked) {
      throw new Error("rideUnavailable");
    }

    transaction.set(bookingRef, {
      rideId: ride.id,
      driverId: ride.driverId,
      passengerId: user.uid,
      driverName: ride.driverName,
      driverPhone,
      driverPhoneMasked,
      passengerName,
      passengerProfession,
      passengerPhone,
      passengerPhoneMasked,
      seatsBooked: normalizedSeatsBooked,
      status: "pending",
      chatId: chatRef.id,
      routeLabel,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    transaction.set(chatRef, {
      rideId: ride.id,
      bookingId: bookingRef.id,
      driverId: ride.driverId,
      passengerId: user.uid,
      participantIds: [ride.driverId, user.uid],
      routeLabel,
      lastMessage: "",
      lastMessageAt: serverTimestamp(),
      unreadCount: {
        [ride.driverId]: 0,
        [user.uid]: 0,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    transaction.update(rideRef, {
      availableSeats: increment(-normalizedSeatsBooked),
      bookingCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  });

  await addDoc(collection(db, "notifications"), {
    userId: ride.driverId,
    title: "New booking request",
    body: `${passengerName} requested ${routeLabel}`,
    type: "booking",
    read: false,
    createdAt: serverTimestamp(),
  });

  return { bookingId: bookingRef.id, chatId: chatRef.id };
};

export const subscribeToDriverBookings = (
  onBookings: (bookings: BookingDocument[]) => void,
  onError: (error: Error) => void,
) => {
  const { auth, db } = requireFirebase();
  const driverId = auth.currentUser?.uid;

  if (!driverId) {
    onBookings([]);
    return () => {};
  }

  return onSnapshot(
    query(
      collection(db, "bookings"),
      where("driverId", "==", driverId),
      where("status", "==", "pending"),
      orderBy("createdAt", "desc"),
    ),
    (snapshot) => {
      onBookings(
        snapshot.docs.map(
          (bookingDoc) => ({ id: bookingDoc.id, ...bookingDoc.data() }) as BookingDocument,
        ),
      );
    },
    onError,
  );
};

export const subscribeToPassengerBookings = (
  onBookings: (bookings: BookingDocument[]) => void,
  onError: (error: Error) => void,
) => {
  const { auth, db } = requireFirebase();
  const passengerId = auth.currentUser?.uid;

  if (!passengerId) {
    onBookings([]);
    return () => {};
  }

  return onSnapshot(
    query(collection(db, "bookings"), where("passengerId", "==", passengerId)),
    (snapshot) => {
      const bookings = snapshot.docs
        .map((bookingDoc) => ({ id: bookingDoc.id, ...bookingDoc.data() }) as BookingDocument)
        .sort((firstBooking, secondBooking) =>
          String(secondBooking.createdAt ?? "").localeCompare(String(firstBooking.createdAt ?? "")),
        );

      onBookings(bookings);
    },
    onError,
  );
};

export const subscribeToCurrentUserBookings = (
  onBookings: (bookings: BookingDocument[]) => void,
  onError: (error: Error) => void,
) => {
  const { auth, db } = requireFirebase();
  const userId = auth.currentUser?.uid;

  if (!userId) {
    onBookings([]);
    return () => {};
  }

  let passengerBookings: BookingDocument[] = [];
  let driverBookings: BookingDocument[] = [];

  const publishMergedBookings = () => {
    const mergedBookings = [...passengerBookings, ...driverBookings]
      .filter(
        (booking, index, bookings) =>
          bookings.findIndex((candidate) => candidate.id === booking.id) === index,
      )
      .sort((firstBooking, secondBooking) =>
        String(secondBooking.createdAt ?? "").localeCompare(String(firstBooking.createdAt ?? "")),
      );

    onBookings(mergedBookings);
  };

  const unsubscribePassenger = onSnapshot(
    query(collection(db, "bookings"), where("passengerId", "==", userId)),
    (snapshot) => {
      passengerBookings = snapshot.docs.map(
        (bookingDoc) => ({ id: bookingDoc.id, ...bookingDoc.data() }) as BookingDocument,
      );
      publishMergedBookings();
    },
    onError,
  );

  const unsubscribeDriver = onSnapshot(
    query(collection(db, "bookings"), where("driverId", "==", userId)),
    (snapshot) => {
      driverBookings = snapshot.docs.map(
        (bookingDoc) => ({ id: bookingDoc.id, ...bookingDoc.data() }) as BookingDocument,
      );
      publishMergedBookings();
    },
    onError,
  );

  return () => {
    unsubscribePassenger();
    unsubscribeDriver();
  };
};

export const updateBookingStatus = async (
  bookingId: string,
  status: BookingDocument["status"],
) => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const bookingRef = doc(db, "bookings", bookingId);
  let notificationUserId: string | null = null;
  let notificationTitle = "Booking updated";
  let notificationBody = "Your booking was updated.";
  let previousStatus: BookingDocument["status"] | null = null;
  let passengerId: string | null = null;
  let driverId: string | null = null;
  let routeLabel = "ride";
  let seatsBooked = 1;

  await runTransaction(db, async (transaction) => {
    const bookingSnapshot = await transaction.get(bookingRef);
    const booking = bookingSnapshot.data() as BookingDocument | undefined;

    if (!bookingSnapshot.exists() || !booking) {
      throw new Error("bookingUnavailable");
    }

    previousStatus = booking.status;
    passengerId = booking.passengerId;
    driverId = booking.driverId;
    routeLabel = booking.routeLabel;
    seatsBooked = booking.seatsBooked;

    if (user.uid !== booking.driverId && user.uid !== booking.passengerId) {
      throw new Error("bookingNotAllowed");
    }

    if (booking.status === "completed" || booking.status === "cancelled" || booking.status === "rejected") {
      throw new Error("bookingAlreadyClosed");
    }

    const isValidTransition =
      (booking.status === "pending" &&
        (status === "accepted" || status === "rejected" || status === "cancelled")) ||
      (booking.status === "accepted" && (status === "completed" || status === "cancelled"));

    if (!isValidTransition) {
      throw new Error("invalidBookingStatusTransition");
    }

    transaction.update(bookingRef, {
      status,
      updatedAt: serverTimestamp(),
    });

    if ((status === "cancelled" || status === "rejected") && previousStatus !== "cancelled") {
      transaction.update(doc(db, "rides", booking.rideId), {
        availableSeats: increment(seatsBooked),
        updatedAt: serverTimestamp(),
      });
    }

    if (status === "completed") {
      transaction.update(doc(db, "users", booking.driverId), {
        totalRides: increment(1),
        updatedAt: serverTimestamp(),
      });
      transaction.update(doc(db, "users", booking.passengerId), {
        totalRides: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
  });

  const actorIsDriver = user.uid === driverId;

  if (status === "accepted") {
    notificationUserId = passengerId;
    notificationTitle = "Booking accepted";
    notificationBody = `${routeLabel} was accepted. You can chat or call now.`;
  } else if (status === "rejected") {
    notificationUserId = passengerId;
    notificationTitle = "Booking rejected";
    notificationBody = `${routeLabel} was rejected. Your seat is no longer reserved.`;
  } else if (status === "cancelled") {
    notificationUserId = actorIsDriver ? passengerId : driverId;
    notificationTitle = "Booking cancelled";
    notificationBody = `${routeLabel} was cancelled.`;
  } else if (status === "completed") {
    notificationUserId = actorIsDriver ? passengerId : driverId;
    notificationTitle = "Ride completed";
    notificationBody = `${routeLabel} was marked completed. You can leave a rating.`;
  }

  if (notificationUserId) {
    await addDoc(collection(db, "notifications"), {
      userId: notificationUserId,
      title: notificationTitle,
      body: notificationBody,
      type: "booking",
      read: false,
      createdAt: serverTimestamp(),
    });
  }
};

export const subscribeToNotifications = (
  onNotifications: (notifications: NotificationDocument[]) => void,
  onError: (error: Error) => void,
) => {
  const { auth, db } = requireFirebase();
  const userId = auth.currentUser?.uid;

  if (!userId) {
    onNotifications([]);
    return () => {};
  }

  return onSnapshot(
    query(collection(db, "notifications"), where("userId", "==", userId)),
    (snapshot) => {
      onNotifications(
        snapshot.docs
          .map((notificationDoc) => ({
            id: notificationDoc.id,
            ...notificationDoc.data(),
          }) as NotificationDocument)
          .sort((first, second) => String(second.createdAt ?? "").localeCompare(String(first.createdAt ?? ""))),
      );
    },
    onError,
  );
};

export const markNotificationAsRead = async (notificationId: string) => {
  const { db } = requireFirebase();

  await setDoc(
    doc(db, "notifications", notificationId),
    {
      read: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
};

export const submitSafetyReport = async ({
  bookingId,
  details,
  reason,
  rideId,
  targetUserId,
}: SubmitSafetyReportInput) => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const trimmedDetails = details.trim();

  if (!trimmedDetails) {
    throw new Error("reportDetailsRequired");
  }

  const reportRef = await addDoc(collection(db, "reports"), {
    reporterId: user.uid,
    targetUserId: targetUserId ?? null,
    rideId: rideId ?? null,
    bookingId: bookingId ?? null,
    reason,
    details: trimmedDetails,
    status: "open",
    createdAt: serverTimestamp(),
  });

  if (targetUserId) {
    await addDoc(collection(db, "notifications"), {
      userId: targetUserId,
      title: "Safety report received",
      body: "A safety report was created and will be reviewed.",
      type: "system",
      read: false,
      createdAt: serverTimestamp(),
    });
  }

  return reportRef.id;
};

export const submitRideRating = async ({
  booking,
  rating,
  comment,
}: {
  booking: BookingDocument;
  rating: number;
  comment?: string;
}) => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const targetUserId = user.uid === booking.passengerId ? booking.driverId : booking.passengerId;

  await setDoc(doc(db, "ratings", `${booking.id}-${user.uid}`), {
    bookingId: booking.id,
    rideId: booking.rideId,
    reviewerId: user.uid,
    targetUserId,
    rating,
    comment: comment?.trim() || null,
    createdAt: serverTimestamp(),
  });

  await setDoc(
    doc(db, "users", targetUserId),
    {
      rating,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  await addDoc(collection(db, "notifications"), {
    userId: targetUserId,
    title: "New rating",
    body: `You received ${rating}/5 for ${booking.routeLabel}`,
    type: "rating",
    read: false,
    createdAt: serverTimestamp(),
  });
};

export const subscribeToChatMessages = (
  chatId: string,
  onMessages: (messages: ChatMessage[]) => void,
  onError: (error: Error) => void,
) => {
  const { db } = requireFirebase();

  return onSnapshot(
    query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc")),
    (snapshot) => {
      onMessages(
        snapshot.docs.map(
          (messageDoc) => ({ id: messageDoc.id, ...messageDoc.data() }) as ChatMessage,
        ),
      );
    },
    onError,
  );
};

export const sendChatMessage = async (chatId: string, text: string, senderRole: UserRole) => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const trimmedText = text.trim();

  if (!trimmedText) {
    return;
  }

  await addDoc(collection(db, "chats", chatId, "messages"), {
    chatId,
    senderId: user.uid,
    senderRole,
    type: "text",
    text: trimmedText,
    readBy: [user.uid],
    createdAt: serverTimestamp(),
  });

  await setDoc(
    doc(db, "chats", chatId),
    {
      lastMessage: trimmedText,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  const chatSnapshot = await getDoc(doc(db, "chats", chatId));
  const chat = chatSnapshot.data() as ChatDocument | undefined;
  const recipientId = chat?.participantIds?.find((participantId) => participantId !== user.uid);

  if (recipientId) {
    await addDoc(collection(db, "notifications"), {
      userId: recipientId,
      title: "New message",
      body: trimmedText,
      type: "message",
      read: false,
      createdAt: serverTimestamp(),
    });
  }
};

export const sendLocationMessage = async ({
  chatId,
  senderRole,
  latitude,
  longitude,
  accuracy,
}: {
  chatId: string;
  senderRole: UserRole;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
}) => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
  const messageText = "Shared current location";

  await addDoc(collection(db, "chats", chatId, "messages"), {
    chatId,
    senderId: user.uid,
    senderRole,
    type: "location",
    text: messageText,
    location: {
      latitude,
      longitude,
      accuracy: accuracy ?? null,
      mapsUrl,
    },
    readBy: [user.uid],
    createdAt: serverTimestamp(),
  });

  await setDoc(
    doc(db, "chats", chatId),
    {
      lastMessage: messageText,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  const chatSnapshot = await getDoc(doc(db, "chats", chatId));
  const chat = chatSnapshot.data() as ChatDocument | undefined;
  const recipientId = chat?.participantIds?.find((participantId) => participantId !== user.uid);

  if (recipientId) {
    await addDoc(collection(db, "notifications"), {
      userId: recipientId,
      title: "Location shared",
      body: messageText,
      type: "message",
      read: false,
      createdAt: serverTimestamp(),
    });
  }
};

export const getCurrentUserRole = async (): Promise<UserRole> => {
  const user = await getOrCreateAuthUser();
  const { db } = requireFirebase();
  const userSnapshot = await getDoc(doc(db, "users", user.uid));
  const role = userSnapshot.data()?.role;

  return role === "driver" ? "driver" : "passenger";
};

export const getCurrentUserId = async () => {
  const user = await getOrCreateAuthUser();
  return user.uid;
};

export const logoutUser = async () => {
  if (auth?.currentUser) {
    await signOut(auth);
  }
};

export const switchGoogleAccount = async () => {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Google may already be signed out; Firebase sign-out is the source of truth.
  }

  if (auth?.currentUser) {
    await signOut(auth);
  }
};

export const getAdminCollectionCounts = async () => {
  const { db } = requireFirebase();
  const [users, rides, bookings, requests, reports] = await Promise.all([
    getDocs(collection(db, "users")),
    getDocs(collection(db, "rides")),
    getDocs(collection(db, "bookings")),
    getDocs(collection(db, "passengerRequests")),
    getDocs(collection(db, "reports")),
  ]);

  return {
    bookings: bookings.size,
    passengerRequests: requests.size,
    reports: reports.size,
    rides: rides.size,
    users: users.size,
  };
};

export const seedDemoData = async () => {
  const { db } = requireFirebase();
  const padDatePart = (value: number) => String(value).padStart(2, "0");
  const toSeedDate = (offsetDays: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`;
  };
  const seedToday = toSeedDate(0);
  const seedTomorrow = toSeedDate(1);
  const translateCity = (cityId: CityId) => {
    const city = getCityById(cityId)!;
    return {
      ...city,
      name: {
        en: cityId.replace("_", " "),
        fr: cityId.replace("_", " "),
        ar: cityId.replace("_", " "),
      },
    };
  };
  const seedDrivers = [
    ["seed-driver-1", "Yassine A.", "+212600000001", "casablanca", "rabat"],
    ["seed-driver-2", "Imane R.", "+212600000002", "rabat", "tangier"],
    ["seed-driver-3", "Karim B.", "+212600000003", "marrakech", "casablanca"],
    ["seed-driver-4", "Nadia L.", "+212600000004", "fes", "meknes"],
  ] as const;
  const seedPassengers = [
    ["seed-passenger-1", "Salma B.", "Student", "casablanca", "rabat"],
    ["seed-passenger-2", "Omar T.", "Engineer", "rabat", "tangier"],
    ["seed-passenger-3", "Amina L.", "Freelancer", "marrakech", "casablanca"],
    ["seed-passenger-4", "Youssef M.", "Student", "fes", "meknes"],
  ] as const;

  await Promise.all([
    ...seedDrivers.map(([id, fullName, phoneNumber]) =>
      setDoc(doc(db, "users", id), {
        id,
        fullName,
        role: "driver",
        phoneNumber,
        phoneMasked: `${phoneNumber.slice(0, 7)}****`,
        preferredLanguage: "fr",
        profession: null,
        photoURL: null,
        isVerified: true,
        rating: 4.8,
        totalRides: 24,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      }),
    ),
    ...seedPassengers.map(([id, fullName, profession]) =>
      setDoc(doc(db, "users", id), {
        id,
        fullName,
        role: "passenger",
        phoneNumber: null,
        phoneMasked: null,
        preferredLanguage: "fr",
        profession,
        photoURL: null,
        isVerified: true,
        rating: null,
        totalRides: 8,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      }),
    ),
    ...seedDrivers.map(([driverId, driverName, , from, to], index) =>
      setDoc(doc(db, "rides", `seed-ride-${index + 1}`), {
        driverId,
        driverName,
        driverRating: 4.8,
        departureCity: translateCity(from),
        destinationCity: translateCity(to),
        departureCityId: from,
        destinationCityId: to,
        availableSeats: index === 0 ? 2 : 3,
        initialSeats: 4,
        travelDate: index < 2 ? seedToday : seedTomorrow,
        travelTime: index < 2 ? "08:30" : "17:00",
        timeFlexibility: index % 2 ? "fixed" : "flexible",
        status: "active",
        bookingCount: index === 0 ? 1 : 0,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      }),
    ),
    ...seedPassengers.map(([passengerId, passengerName, profession, from, to], index) =>
      setDoc(doc(db, "passengerRequests", `seed-request-${index + 1}`), {
        passengerId,
        passengerName,
        passengerProfession: profession,
        departureCity: translateCity(from),
        destinationCity: translateCity(to),
        departureCityId: from,
        destinationCityId: to,
        seatsNeeded: index === 1 ? 2 : 1,
        travelDate: index < 2 ? seedToday : seedTomorrow,
        status: "active",
        createdAt: serverTimestamp(),
      }),
    ),
  ]);
};
