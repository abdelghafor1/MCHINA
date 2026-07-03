import { useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { LocateFixed, MapPin, Mic, Pause, Play, Send } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/i18n/LanguageProvider";
import {
  ChatMessage,
  UserRole,
  getCurrentUserId,
  getCurrentUserRole,
  isFirebaseConfigured,
  isFirebaseMockConfig,
  sendChatMessage,
  sendLocationMessage,
  subscribeToChatMessages,
} from "@/services/firebase";

export default function ChatScreen() {
  const { chatId } = useLocalSearchParams<{ chatId: string }>();
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>("passenger");
  const [isSending, setIsSending] = useState(false);
  const [isSendingLocation, setIsSendingLocation] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const openMaps = async (latitude: number, longitude: number) => {
    const label = encodeURIComponent("Mchiina location");
    const url =
      Platform.OS === "ios"
        ? `http://maps.apple.com/?ll=${latitude},${longitude}&q=${label}`
        : `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`;
    const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

    try {
      const canOpenNativeMaps = await Linking.canOpenURL(url);
      await Linking.openURL(canOpenNativeMaps ? url : fallbackUrl);
    } catch {
      await Linking.openURL(fallbackUrl);
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured || isFirebaseMockConfig) {
      setCurrentUserId("mock-driver");
      setCurrentRole("driver");
      setStatus(null);
      return;
    }

    getCurrentUserId().then(setCurrentUserId).catch(() => setStatus(t("errors.generic")));
    getCurrentUserRole().then(setCurrentRole).catch(() => setCurrentRole("passenger"));
  }, [t]);

  useEffect(() => {
    if (!chatId || !isFirebaseConfigured || isFirebaseMockConfig) {
      if (chatId && isFirebaseMockConfig) {
        setMessages([
          {
            id: "mock-welcome",
            chatId,
            senderId: "mock-passenger",
            senderRole: "passenger",
            type: "text",
            text: t("passenger.bookingHint"),
            readBy: ["mock-passenger"],
          },
        ]);
      }
      return;
    }

    try {
      return subscribeToChatMessages(
        chatId,
        (nextMessages) => {
          setMessages(nextMessages);
          setStatus(null);
          requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
        },
        () => setStatus(t("errors.generic")),
      );
    } catch {
      setStatus(t("errors.generic"));
      return undefined;
    }
  }, [chatId, t]);

  const handleSend = async () => {
    if (!chatId || !text.trim()) {
      return;
    }

    setIsSending(true);

    try {
      if (isFirebaseMockConfig) {
        setMessages((currentMessages) => [
          ...currentMessages,
          {
            id: `mock-message-${Date.now()}`,
            chatId,
            senderId: currentUserId ?? "mock-driver",
            senderRole: currentRole,
            type: "text",
            text: text.trim(),
            readBy: [currentUserId ?? "mock-driver"],
          },
        ]);
        setText("");
        requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
        return;
      }

      await sendChatMessage(chatId, text, currentRole);
      setText("");
    } catch {
      setStatus(t("errors.generic"));
    } finally {
      setIsSending(false);
    }
  };

  const handleAudioMessage = () => {
    if (!chatId) {
      return;
    }

    setIsRecording(false);
    setMessages((currentMessages) => [
      ...currentMessages,
      {
        id: `mock-audio-${Date.now()}`,
        chatId,
        senderId: currentUserId ?? "mock-driver",
        senderRole: currentRole,
        type: "audio",
        text: "Audio message",
        duration: "0:14",
        readBy: [currentUserId ?? "mock-driver"],
      },
    ]);
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  };

  const handleShareLocation = async () => {
    if (!chatId) {
      return;
    }

    setIsSendingLocation(true);
    setStatus(null);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        setStatus(t("errors.locationPermissionDenied"));
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude, accuracy } = position.coords;
      const locationMessage: ChatMessage = {
        id: `mock-location-${Date.now()}`,
        chatId,
        senderId: currentUserId ?? "mock-driver",
        senderRole: currentRole,
        type: "location",
        text: t("chat.locationShared"),
        location: {
          latitude,
          longitude,
          accuracy,
          mapsUrl: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
        },
        readBy: [currentUserId ?? "mock-driver"],
      };

      if (!isFirebaseConfigured || isFirebaseMockConfig) {
        setMessages((currentMessages) => [...currentMessages, locationMessage]);
        requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
        return;
      }

      await sendLocationMessage({
        chatId,
        senderRole: currentRole,
        latitude,
        longitude,
        accuracy,
      });
    } catch (error) {
      console.error("Share location failed", error);
      setStatus(t("errors.locationUnavailable"));
    } finally {
      setIsSendingLocation(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-canvas"
    >
      <View className="border-b border-emerald-100 bg-white px-6 py-4">
        <Text className={`text-sm font-black uppercase text-indigo-600 ${isRtl ? "text-right" : "text-left"}`}>
          {t("chat.title")}
        </Text>
        <Text className={`mt-1 text-2xl font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
          {t("passenger.chat")}
        </Text>
      </View>

      {status ? (
        <Text className={`mx-6 mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-500 ${isRtl ? "text-right" : "text-left"}`}>
          {status}
        </Text>
      ) : null}

      <FlatList
        className="flex-1"
        contentContainerClassName="gap-3 px-6 py-5"
        data={messages}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text className="mt-12 text-center text-sm font-bold text-muted">{t("chat.noMessages")}</Text>
        }
        ref={listRef}
        renderItem={({ item }) => {
          const isMine = item.senderId === currentUserId;
          const isDriver = item.senderRole === "driver";

          return (
            <View className={`max-w-[82%] ${isMine ? "self-end" : "self-start"}`}>
              <Text
                className={`mb-1 text-[10px] font-black uppercase ${
                  isMine ? "text-right text-indigo-600" : "text-left text-emerald-700"
                }`}
              >
                {isDriver ? t("onboarding.driver") : t("onboarding.passenger")}
              </Text>
              <View
                className={`rounded-[24px] px-4 py-3 ${
                  isMine ? "rounded-br-md bg-indigo-600" : "rounded-bl-md bg-white"
                } ${!isMine && isDriver ? "border border-emerald-100" : ""}`}
              >
                {item.type === "audio" ? (
                  <View className={`min-w-56 items-center gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                    <View className={`h-9 w-9 items-center justify-center rounded-full ${isMine ? "bg-white/20" : "bg-emerald-50"}`}>
                      <Play color={isMine ? "#FFFFFF" : "#047857"} size={17} fill={isMine ? "#FFFFFF" : "#047857"} />
                    </View>
                    <View className="flex-1">
                      <View className={`items-center gap-1 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                        {[0.35, 0.6, 0.85, 0.45, 0.75, 0.5, 0.9].map((height, index) => (
                          <View
                            className={`w-1 rounded-full ${isMine ? "bg-white/80" : "bg-indigo-500"}`}
                            key={`${item.id}-${index}`}
                            style={{ height: 22 * height }}
                          />
                        ))}
                      </View>
                      <Text className={`mt-1 text-xs font-black ${isMine ? "text-white/80" : "text-muted"}`}>
                        {item.duration ?? "0:14"}
                      </Text>
                    </View>
                  </View>
                ) : item.type === "location" && item.location ? (
                  <View className="min-w-56 gap-3">
                    <View className={`items-center gap-3 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
                      <View className={`h-10 w-10 items-center justify-center rounded-full ${isMine ? "bg-white/20" : "bg-emerald-50"}`}>
                        <MapPin color={isMine ? "#FFFFFF" : "#047857"} size={19} strokeWidth={2.8} />
                      </View>
                      <View className="flex-1">
                        <Text className={`text-base font-black ${isMine ? "text-white" : "text-emerald-900"} ${isRtl ? "text-right" : "text-left"}`}>
                          {t("chat.locationShared")}
                        </Text>
                        <Text className={`mt-1 text-xs font-bold ${isMine ? "text-white/75" : "text-muted"} ${isRtl ? "text-right" : "text-left"}`}>
                          {item.location.latitude.toFixed(5)}, {item.location.longitude.toFixed(5)}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      className={`rounded-2xl px-4 py-3 ${isMine ? "bg-white/15" : "bg-indigo-50"}`}
                      onPress={() => openMaps(item.location!.latitude, item.location!.longitude)}
                    >
                      <Text className={`text-center text-sm font-black ${isMine ? "text-white" : "text-indigo-600"}`}>
                        {t("chat.openInMaps")}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text
                    className={`text-base leading-6 ${isMine ? "text-white" : "text-ink"} ${
                      isRtl ? "text-right" : "text-left"
                    }`}
                    style={{ writingDirection: direction }}
                  >
                    {item.text}
                  </Text>
                )}
              </View>
            </View>
          );
        }}
      />

      {isRecording ? (
        <View className={`border-t border-emerald-100 bg-emerald-50 px-5 py-3 ${isRtl ? "flex-row-reverse" : "flex-row"} items-center gap-3`}>
          <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-900">
            <Mic color="#FFFFFF" size={20} />
          </View>
          <View className="flex-1">
            <Text className={`font-black text-emerald-900 ${isRtl ? "text-right" : "text-left"}`}>
              Enregistrement vocal...
            </Text>
            <View className={`mt-2 items-center gap-1 ${isRtl ? "flex-row-reverse" : "flex-row"}`}>
              {[0.25, 0.6, 0.9, 0.45, 0.75, 0.35, 0.65, 0.5].map((height, index) => (
                <View
                  className="w-1 rounded-full bg-indigo-500"
                  key={`recording-${index}`}
                  style={{ height: 26 * height }}
                />
              ))}
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            className="h-11 w-11 items-center justify-center rounded-full bg-indigo-600"
            onPress={handleAudioMessage}
          >
            <Pause color="#FFFFFF" size={19} fill="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}

      <View className={`border-t border-emerald-100 bg-white px-4 py-4 ${isRtl ? "flex-row-reverse" : "flex-row"} gap-3`}>
        <Pressable
          accessibilityRole="button"
          className="h-14 w-14 items-center justify-center rounded-3xl bg-indigo-50"
          disabled={isSendingLocation}
          onPress={handleShareLocation}
        >
          {isSendingLocation ? (
            <ActivityIndicator color="#4F46E5" />
          ) : (
            <LocateFixed color="#4F46E5" size={22} strokeWidth={2.7} />
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          className={`h-14 w-14 items-center justify-center rounded-3xl ${
            isRecording ? "bg-indigo-600" : "bg-emerald-50"
          }`}
          onLongPress={() => setIsRecording(true)}
          onPress={() => setIsRecording((current) => !current)}
          onPressOut={() => {
            if (isRecording) {
              handleAudioMessage();
            }
          }}
        >
          <Mic color={isRecording ? "#FFFFFF" : "#047857"} size={22} strokeWidth={2.7} />
        </Pressable>
        <TextInput
          accessibilityLabel={t("chat.placeholder")}
          className={`min-h-14 flex-1 rounded-3xl bg-emerald-50 px-5 py-3 text-base font-semibold text-ink ${
            isRtl ? "text-right" : "text-left"
          }`}
          multiline
          onChangeText={setText}
          placeholder={t("chat.placeholder")}
          placeholderTextColor="#8EA19A"
          style={{ writingDirection: direction }}
          value={text}
        />
        <Pressable
          accessibilityRole="button"
          className="h-14 w-14 items-center justify-center rounded-3xl bg-emerald-900"
          disabled={isSending}
          onPress={handleSend}
        >
          {isSending ? <ActivityIndicator color="#FFFFFF" /> : <Send color="#FFFFFF" size={22} />}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
