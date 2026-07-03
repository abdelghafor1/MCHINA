import AsyncStorage from "@react-native-async-storage/async-storage";
import { PropsWithChildren, createContext, useContext, useEffect, useMemo, useState } from "react";
import { I18nManager, Text, TextInput } from "react-native";

import i18n, {
  AppDirection,
  AppLanguage,
  LANGUAGE_STORAGE_KEY,
  getInitialLanguage,
  getLanguageDirection,
  supportedLanguages,
} from "./index";

type LanguageContextValue = {
  direction: AppDirection;
  isReady: boolean;
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
  toggleLanguage: () => Promise<void>;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const setGlobalTextDirection = (direction: AppDirection) => {
  const DirectionalText = Text as typeof Text & {
    defaultProps?: { style?: unknown };
  };
  DirectionalText.defaultProps = DirectionalText.defaultProps ?? {};
  DirectionalText.defaultProps.style = [{ writingDirection: direction }];

  const DirectionalTextInput = TextInput as typeof TextInput & {
    defaultProps?: { style?: unknown };
  };
  DirectionalTextInput.defaultProps = DirectionalTextInput.defaultProps ?? {};
  DirectionalTextInput.defaultProps.style = [{ writingDirection: direction }];
};

const setWebDocumentDirection = (direction: AppDirection, language: AppLanguage) => {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.setAttribute("dir", direction);
  document.documentElement.setAttribute("lang", language);
  document.body.setAttribute("dir", direction);
};

export function LanguageProvider({ children }: PropsWithChildren) {
  const [language, setLanguageState] = useState<AppLanguage>("en");
  const [isReady, setIsReady] = useState(false);

  const applyLanguage = async (nextLanguage: AppLanguage) => {
    const nextDirection = getLanguageDirection(nextLanguage);

    I18nManager.allowRTL(nextDirection === "rtl");
    I18nManager.forceRTL(nextDirection === "rtl");
    setGlobalTextDirection(nextDirection);
    setWebDocumentDirection(nextDirection, nextLanguage);

    await i18n.changeLanguage(nextLanguage);
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    setLanguageState(nextLanguage);
  };

  useEffect(() => {
    getInitialLanguage()
      .then(applyLanguage)
      .finally(() => setIsReady(true));
  }, []);

  const value = useMemo<LanguageContextValue>(() => {
    const direction = getLanguageDirection(language);

    return {
      direction,
      isReady,
      language,
      setLanguage: applyLanguage,
      toggleLanguage: async () => {
        const currentIndex = supportedLanguages.indexOf(language);
        const nextLanguage = supportedLanguages[(currentIndex + 1) % supportedLanguages.length];
        await applyLanguage(nextLanguage);
      },
    };
  }, [isReady, language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }

  return context;
};
