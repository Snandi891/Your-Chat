import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Alert,
  Animated,
  Easing,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient"; // ✅ Import LinearGradient

export default function ChatItem({ chat, currentUserId, onPress, onDelete }) {
  const [scaleAnim] = useState(new Animated.Value(1));
  const otherUser = chat.users.find((u) => u._id !== currentUserId);

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: 0.97,
      duration: 100,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: 100,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Delete Chat",
      `Are you sure you want to delete the chat with ${
        otherUser?.username || "this user"
      }?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          onPress: () => onDelete(chat._id),
          style: "destructive",
        },
      ]
    );
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableWithoutFeedback
        onLongPress={handleLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
          {/* Gradient Background Wrapper */}
          <LinearGradient
            colors={["#6DD5FA", "#2980B9"]} // ✅ Sky blue gradient
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.card}
          >
            {/* Avatar */}
            <View style={styles.avatarContainer}>
              <View
                style={[
                  styles.avatar,
                  {
                    backgroundColor: getAvatarColor(otherUser?.username || "?"),
                  },
                ]}
              >
                <Text style={styles.avatarText}>
                  {otherUser?.username?.[0]?.toUpperCase() || "?"}
                </Text>
              </View>

              {chat.unreadCount > 0 && <View style={styles.unreadBadge}></View>}
            </View>

            {/* Info */}
            <View style={styles.info}>
              <Text style={styles.username} numberOfLines={1}>
                {otherUser?.username || "Unknown User"}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {otherUser?.email || "No email available"}
              </Text>
            </View>

            {/* Right Side */}
            <View style={styles.rightContainer}>
              {chat.lastMessage && (
                <Text style={styles.timeText} numberOfLines={1}>
                  {formatTime(chat.lastMessage.createdAt)}
                </Text>
              )}
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  handleLongPress();
                }}
                style={styles.deleteBtn}
              >
                <Ionicons name="trash-outline" size={22} color="#888" />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </TouchableWithoutFeedback>
    </Animated.View>
  );
}

// --- Helpers ---
const getAvatarColor = (str) => {
  const colors = [
    "#5E72E4",
    "#FF9190",
    "#6B7FED",
    "#FFCE54",
    "#A0D568",
    "#4FC1E9",
    "#ED5565",
    "#AC92EC",
    "#EC87C0",
    "#48CFAD",
  ];
  const index =
    Math.abs(str.split("").reduce((a, b) => a + b.charCodeAt(0), 0)) %
    colors.length;
  return colors[index];
};

const formatTime = (timestamp) => {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  const now = new Date();
  const diffInHours = (now - date) / (1000 * 60 * 60);
  if (diffInHours < 24) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } else if (diffInHours < 48) {
    return "Yesterday";
  } else {
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  }
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    padding: 12,
    marginHorizontal: 5,
    marginBottom: 8,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  avatarContainer: {
    position: "relative",
    marginRight: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  unreadBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FF3B30",
    borderWidth: 2,
    borderColor: "#fff",
  },
  info: {
    flex: 1,
    marginRight: 12,
  },
  username: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff", // ✅ White text on gradient
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: "#E0E0E0",
  },
  rightContainer: {
    alignItems: "flex-end",
  },
  timeText: {
    fontSize: 12,
    color: "#F0F0F0",
    marginBottom: 8,
  },
  deleteBtn: {
    padding: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 8,
  },
});
