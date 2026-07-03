import { Platform, StyleSheet } from "react-native";

type NativeWindStyleSheet = typeof StyleSheet & {
  setFlag?: (name: "darkMode", value: "class") => void;
};

if (Platform.OS === "web") {
  (StyleSheet as NativeWindStyleSheet).setFlag?.("darkMode", "class");
}
