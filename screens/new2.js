import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { useFocusEffect } from "@react-navigation/native";
import { API_URL } from "../config/env";

export default function ChatList({ navigation }) {
  const [user, setUser] = useState(null);
  const [chats, setChats] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  // ✅ Unique connections count
  const connections = useMemo(() => {
    if (!Array.isArray(chats) || !chats.length) return 0;
    const allMembers = chats.flatMap((chat) =>
      Array.isArray(chat?.members)
        ? chat.members.filter((m) => m?._id && m._id !== user?._id)
        : []
    );
    return new Set(allMembers.map((m) => m._id)).size;
  }, [chats, user]);

  // ✅ Unread count (for all chats)
  const unreadCount = useMemo(() => {
    if (!Array.isArray(chats) || chats.length === 0) return 0;
    return chats.reduce(
      (count, chat) =>
        count + (typeof chat?.unreadCount === "number" ? chat.unreadCount : 0),
      0
    );
  }, [chats]);

  const loadUser = async () => {
    try {
      const stored = await AsyncStorage.getItem("user");
      if (stored) {
        const parsed = JSON.parse(stored);
        const res = await axios.get(`${API_URL}/chat/user/${parsed._id}`);
        setUser(res.data);
      } else {
        navigation.reset({ index: 0, routes: [{ name: "Login" }] });
      }
    } catch (err) {
      console.error("❌ Failed to load user", err.message);
      Alert.alert("Error", "Failed to load user");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadUser();
    }, [])
  );

  useEffect(() => {
    if (user?._id) fetchChats();
  }, [user]);

  const fetchChats = async () => {
    try {
      const res = await axios.get(`${API_URL}/chat/${user._id}`);
      // 🔹 Add mock unread counts for demo
      const chatsWithUnread = res.data.map((chat) => ({
        ...chat,
        unreadCount: Math.floor(Math.random() * 3), // replace with backend value
      }));
      setChats(chatsWithUnread);
    } catch (err) {
      console.error("❌ Failed to load chats", err.message);
      Alert.alert("Error", "Could not fetch chats");
    }
  };

  const handleDelete = async (chatId) => {
    try {
      await axios.delete(`${API_URL}/chat/${chatId}`);
      setChats((prev) => prev.filter((c) => c._id !== chatId));
    } catch (err) {
      console.error("❌ Failed to delete chat:", err.message);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchChats().finally(() => setRefreshing(false));
  }, [user]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C63FF" />
        <Text style={styles.loadingText}>Loading your chats...</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={chats}
      keyExtractor={(item) => item._id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      renderItem={({ item: chat }) => {
        const otherMember = chat.members.find((m) => m._id !== user?._id);
        return (
          <TouchableOpacity
            style={styles.chatItem}
            onPress={() =>
              navigation.navigate("ChatScreen", { chatId: chat._id })
            }
            onLongPress={() => handleDelete(chat._id)}
          >
            <View style={styles.avatarContainer}>
              <Image
                source={{
                  uri:
                    otherMember?.profileImage ||
                    "https://cdn-icons-png.flaticon.com/512/149/149071.png",
                }}
                style={styles.avatar}
              />
              {/* ✅ Green Dot when unread messages exist */}
              {chat.unreadCount > 0 && <View style={styles.greenDot} />}
            </View>
            <View style={styles.chatInfo}>
              <Text style={styles.chatName}>
                {otherMember?.username || "Unknown User"}
              </Text>
              <Text style={styles.lastMsg}>
                {chat.lastMessage || "No messages yet"}
              </Text>
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#6C63FF",
  },
  chatItem: {
    flexDirection: "row",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    alignItems: "center",
  },
  avatarContainer: {
    position: "relative",
    marginRight: 15,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  greenDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "green",
    borderWidth: 2,
    borderColor: "#fff",
  },
  chatInfo: {
    flex: 1,
  },
  chatName: {
    fontSize: 16,
    fontWeight: "600",
  },
  lastMsg: {
    fontSize: 14,
    color: "#666",
  },
});
