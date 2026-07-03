# MCHINA

MCHINA is a premium inter-city carpooling mobile app for Morocco, built with Expo, React Native, TypeScript, Firebase, NativeWind, and Expo Router.

## Main Features

- Google sign-in and Firebase integration
- Passenger ride search and request publishing
- Driver ride publishing and passenger request discovery
- Real-time chat flow
- Booking and ride dashboards
- Arabic, French, and English localization
- RTL support for Arabic
- Premium mobile UI with NativeWind
- Android build support

## Tech Stack

- Expo React Native
- TypeScript
- Expo Router
- Firebase Auth and Cloud Firestore
- NativeWind / Tailwind CSS
- react-native-maps
- expo-notifications
- expo-location

## Local Setup

```bash
npm install
npm run android
```

Create a `.env` file from `.env.example` and add your Firebase public configuration before running the app.

## Useful Scripts

```bash
npm run typecheck
npm run android
npm run android:apk:release
```

## Android Package

```text
com.abdelghafor.mchina
```
