import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import ar from "./locales/ar.json";
import en from "./locales/en.json";
import fr from "./locales/fr.json";

export const LANGUAGE_STORAGE_KEY = "mchiina.language";

export const supportedLanguages = ["en", "ar", "fr"] as const;
export type AppLanguage = (typeof supportedLanguages)[number];
export type AppDirection = "ltr" | "rtl";

export const languageLabels: Record<AppLanguage, string> = {
  en: "EN",
  ar: "ع",
  fr: "FR",
};

export const languageNames: Record<AppLanguage, string> = {
  en: "English",
  ar: "العربية",
  fr: "Français",
};

export const getLanguageDirection = (language: AppLanguage): AppDirection =>
  language === "ar" ? "rtl" : "ltr";

const normalizeLanguage = (language?: string | null): AppLanguage => {
  const code = language?.split("-")[0]?.toLowerCase();
  return supportedLanguages.includes(code as AppLanguage)
    ? (code as AppLanguage)
    : "en";
};

export const getInitialLanguage = async (): Promise<AppLanguage> => {
  const storedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);

  if (storedLanguage) {
    return normalizeLanguage(storedLanguage);
  }

  const deviceLanguage = Localization.getLocales()[0]?.languageTag;
  return normalizeLanguage(deviceLanguage);
};

i18n.use(initReactI18next).init({
  compatibilityJSON: "v4",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
  lng: "en",
  resources: {
    ar: { translation: ar },
    en: { translation: en },
    fr: { translation: fr },
  },
});

export default i18n;
