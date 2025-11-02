import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  TextInput,
  FlatList,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  TouchableOpacity,
  Image,
  Dimensions,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { io } from "socket.io-client";
import { API_URL } from "../config/env";
import axios from "axios";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import ImageViewing from "react-native-image-viewing";
import moment from "moment";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import * as Animatable from "react-native-animatable";

const screenWidth = Dimensions.get("window").width;
const screenHeight = Dimensions.get("window").height;
let socket;

const formatDateLabel = (dateString) => {
  const date = moment(dateString).startOf("day");
  const today = moment().startOf("day");
  const yesterday = moment().subtract(1, "days").startOf("day");

  if (date.isSame(today)) return "Today";
  if (date.isSame(yesterday)) return "Yesterday";
  return date.format("MMMM D, YYYY");
};

export default function ChatRoomScreen({ route }) {
  const { chat, user } = route.params;
  const navigation = useNavigation();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [isImageViewVisible, setIsImageViewVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const flatListRef = useRef();
  const typingTimeout = useRef(null);

  useEffect(() => {
    const loadTheme = async () => {
      const stored = await AsyncStorage.getItem("chatTheme");
      if (stored === "dark") setIsDarkMode(true);
    };
    loadTheme();
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );

    const keyboardDidHideListener = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  const toggleTheme = async () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    await AsyncStorage.setItem("chatTheme", newTheme ? "dark" : "light");
  };

  useEffect(() => {
    socket = io(API_URL.replace("/api", ""));
    socket.emit("join_chat", chat._id);

    socket.on("receive_message", (msg) => {
      if (msg.chatId === chat._id) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    socket.on("typing", (typingUser) => {
      if (typingUser._id !== user._id) {
        setTypingUsers((prev) => {
          if (!prev.find((u) => u._id === typingUser._id)) {
            return [...prev, typingUser];
          }
          return prev;
        });
      }
    });

    socket.on("stop_typing", (typingUser) => {
      setTypingUsers((prev) => prev.filter((u) => u._id !== typingUser._id));
    });

    const fetchMessages = async () => {
      try {
        const res = await axios.get(`${API_URL}/chat/messages/${chat._id}`);
        setMessages(res.data);
      } catch (err) {
        console.error("❌ Failed to fetch messages", err.message);
      }
    };

    fetchMessages();

    return () => {
      socket.emit("stop_typing", { _id: user._id }, chat._id);
      socket.off("receive_message");
      socket.off("typing");
      socket.off("stop_typing");
      socket.disconnect();
    };
  }, []);

  const isOwnMessage = (item) =>
    item.senderId === user._id || item.sender?._id === user._id;

  const sendMessage = () => {
    if (!message.trim()) return;

    const msg = {
      chatId: chat._id,
      senderId: user._id,
      text: message.trim(),
      createdAt: new Date().toISOString(),
    };

    socket.emit("send_message", msg);
    socket.emit("stop_typing", { _id: user._id }, chat._id);
    setMessage("");
  };

  const handleTyping = (text) => {
    setMessage(text);
    socket.emit("typing", { _id: user._id, name: user.name }, chat._id);

    if (typingTimeout.current) clearTimeout(typingTimeout.current);

    typingTimeout.current = setTimeout(() => {
      socket.emit("stop_typing", { _id: user._id }, chat._id);
    }, 2000);
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      uploadToCloudinary(result.assets[0].uri);
    }
  };

  const uploadToCloudinary = async (uri) => {
    const formData = new FormData();
    formData.append("file", {
      uri,
      name: "photo.jpg",
      type: "image/jpeg",
    });
    formData.append("upload_preset", "chattingapp-user");

    try {
      const res = await axios.post(
        "https://api.cloudinary.com/v1_1/dx83znfiy/image/upload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      const imageUrl = res.data.secure_url;

      const msg = {
        chatId: chat._id,
        senderId: user._id,
        image: imageUrl,
        createdAt: new Date().toISOString(),
      };
      socket.emit("send_message", msg);
    } catch (err) {
      console.error("❌ Cloudinary upload failed", err.message);
    }
  };

  const groupedMessages = [];
  let lastDate = null;

  messages.forEach((msg) => {
    const msgDate = moment(msg.createdAt).startOf("day").toISOString();

    if (msgDate !== lastDate) {
      groupedMessages.push({
        type: "date",
        id: msgDate,
        label: formatDateLabel(msg.createdAt),
      });
      lastDate = msgDate;
    }

    groupedMessages.push({ type: "message", ...msg });
  });

  const themeStyles = {
    container: {
      backgroundColor: isDarkMode ? "transparent" : "#f2f2f2",
    },
    bubbleOwn: {
      backgroundColor: isDarkMode ? "#3d7a4e" : "#dcf8c6",
    },
    bubbleOther: {
      backgroundColor: isDarkMode ? "#2c2c2e" : "#fff",
    },
    text: {
      color: isDarkMode ? "#fff" : "#333",
    },
  };

  return (
    <View style={[styles.container, themeStyles.container]}>
      {/* Animated Gradient Background for Dark Mode */}
      {isDarkMode ? (
        <Animatable.View
          animation="pulse"
          easing="ease-in-out"
          iterationCount="infinite"
          duration={6000}
          style={StyleSheet.absoluteFill}
        >
          <LinearGradient
            colors={["#0f0f0f", "#1a1a1d", "#141416"]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </Animatable.View>
      ) : (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: "#f2f2f2" }]}
        />
      )}

      {/* Header */}
      <LinearGradient
        colors={["#515bd4", "#8134af", "#dd2a7b"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.chatTitle}>{chat?.name || "Chat"}</Text>
        </View>

        <TouchableOpacity onPress={toggleTheme} style={styles.themeToggle}>
          <Ionicons
            name={isDarkMode ? "sunny-outline" : "moon-outline"}
            size={22}
            color="#fff"
          />
        </TouchableOpacity>
      </LinearGradient>

      {/* Messages List with proper spacing for keyboard */}
      <FlatList
        ref={flatListRef}
        data={groupedMessages}
        keyExtractor={(item, index) => item._id || item.id || index.toString()}
        renderItem={({ item }) => {
          if (item.type === "date") {
            return (
              <View style={styles.dateSeparator}>
                <Text
                  style={[styles.dateText, isDarkMode && styles.dateTextDark]}
                >
                  {item.label}
                </Text>
              </View>
            );
          }

          const isOwn = isOwnMessage(item);
          return (
            <View
              style={[
                styles.messageBubble,
                isOwn
                  ? [styles.own, themeStyles.bubbleOwn]
                  : [styles.other, themeStyles.bubbleOther],
              ]}
            >
              {item.text ? (
                <Text style={[styles.messageText, themeStyles.text]}>
                  {item.text}
                </Text>
              ) : null}
              {item.image ? (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedImage([{ uri: item.image }]);
                    setIsImageViewVisible(true);
                  }}
                >
                  <Image
                    source={{ uri: item.image }}
                    style={styles.chatImage}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ) : null}
              <Text style={[styles.messageTime, themeStyles.text]}>
                {item.createdAt && moment(item.createdAt).format("hh:mm A")}
              </Text>
            </View>
          );
        }}
        ListFooterComponent={
          typingUsers.length > 0 ? (
            <View style={styles.typingContainer}>
              <Text
                style={[
                  styles.typingIndicator,
                  isDarkMode && styles.typingIndicatorDark,
                ]}
              >
                {typingUsers.map((u) => u.name || "Someone").join(", ")} is
                typing...
              </Text>
            </View>
          ) : null
        }
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 80 : 80 },
        ]}
        onContentSizeChange={() => {
          if (flatListRef.current && messages.length > 0) {
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
          }
        }}
        onLayout={() => {
          if (flatListRef.current && messages.length > 0) {
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
          }
        }}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />

      <View style={{ padding: 20, margin: 20 }}></View>

      {/* Input Container with KeyboardAvoidingView */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        style={[
          styles.inputContainer,
          { bottom: keyboardHeight > 0 ? keyboardHeight : 0 },
        ]}
      >
        <BlurView
          intensity={isDarkMode ? 100 : 80}
          tint={isDarkMode ? "dark" : "light"}
          style={styles.inputInnerContainer}
        >
          <TouchableOpacity onPress={pickImage} style={styles.iconButton}>
            <Ionicons
              name="image-outline"
              size={24}
              color={isDarkMode ? "#ddd" : "#555"}
            />
          </TouchableOpacity>

          <TextInput
            value={message}
            onChangeText={handleTyping}
            placeholder="Type a message"
            placeholderTextColor={isDarkMode ? "#aaa" : "#999"}
            style={[styles.input, themeStyles.text]}
            multiline={true}
            maxLength={500}
          />

          <TouchableOpacity
            style={[
              styles.sendButton,
              !message.trim() && styles.sendButtonDisabled,
            ]}
            onPress={sendMessage}
            disabled={!message.trim()}
          >
            <LinearGradient
              colors={
                message.trim()
                  ? ["#f58529", "#dd2a7b", "#8134af", "#515bd4"]
                  : [isDarkMode ? "#444" : "#ccc", isDarkMode ? "#555" : "#ddd"]
              }
              style={styles.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="send" size={20} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </BlurView>
      </KeyboardAvoidingView>

      <ImageViewing
        images={selectedImage || []}
        imageIndex={0}
        visible={isImageViewVisible}
        onRequestClose={() => setIsImageViewVisible(false)}
        backgroundColor={isDarkMode ? "#000" : "#fff"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingTop: Platform.OS === "ios" ? 50 : 30,
    paddingBottom: 12,
    elevation: 4,
    zIndex: 10,
  },
  backButton: {
    padding: 6,
    marginRight: 10,
  },
  themeToggle: {
    padding: 6,
  },
  headerContent: {
    flex: 1,
    marginLeft: 10,
  },
  chatTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
  },
  messageBubble: {
    padding: 12,
    marginVertical: 4,
    borderRadius: 16,
    maxWidth: "75%",

    // paddingBottom: 12,
    // marginBottom: 52,
  },
  own: {
    alignSelf: "flex-end",
    borderBottomRightRadius: 4,
  },
  other: {
    alignSelf: "flex-start",
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
  },
  messageTime: {
    fontSize: 12,
    marginTop: 4,
    textAlign: "right",
    opacity: 0.7,
  },
  chatImage: {
    width: screenWidth * 0.6,
    height: screenWidth * 0.6,
    borderRadius: 12,
    marginTop: 5,
    alignSelf: "center",
    backgroundColor: "#eee",
  },
  listContent: {
    padding: 15,
    paddingBottom: 80,
  },
  inputContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  inputInnerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    margin: 10,
    borderRadius: 30,
    marginBottom: 60,
    overflow: "hidden",
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    fontSize: 16,
    marginHorizontal: 8,
    maxHeight: 100,
  },
  sendButton: {
    borderRadius: 24,
    overflow: "hidden",
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  gradient: {
    padding: 12,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  iconButton: {
    padding: 8,
  },
  dateSeparator: {
    alignItems: "center",
    marginVertical: 16,
  },
  dateText: {
    fontSize: 13,
    color: "#888",
    backgroundColor: "#e0e0e0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  dateTextDark: {
    color: "#ccc",
    backgroundColor: "#333",
  },
  typingContainer: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  typingIndicator: {
    fontStyle: "italic",
    fontSize: 14,
    color: "#888",
  },
  typingIndicatorDark: {
    color: "#aaa",
  },
});
