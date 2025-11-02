import React, { useCallback, useEffect, useState, useMemo } from "react";
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
  Alert,
  StatusBar,
  SafeAreaView,
  Dimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "../config/env";
import ChatItem from "../components/ChatItem";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

const { width } = Dimensions.get("window");

export default function ChatListScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [chats, setChats] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Calculate dynamic stats
  // Calculate dynamic stats
  const connections = useMemo(() => {
    if (!Array.isArray(chats) || !chats.length) return 0;

    // Extract all unique user IDs from all chats (excluding current user)
    const allMembers = chats.flatMap((chat) =>
      Array.isArray(chat?.members)
        ? chat.members.filter(
            (member) => member?._id && member._id !== user?._id
          )
        : []
    );

    const uniqueConnections = new Set(allMembers.map((member) => member._id));
    return uniqueConnections.size;
  }, [chats, user]);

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
      // Add mock unread counts for demonstration
      const chatsWithUnread = res.data.map((chat) => ({
        ...chat,
        unreadCount: Math.floor(Math.random() * 5), // Random unread messages for demo
      }));
      setChats(chatsWithUnread);
    } catch (error) {
      console.error("❌ Failed to load chats", error.message);
      Alert.alert("Error", "Could not fetch chats");
    }
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem("user");
          navigation.reset({ index: 0, routes: [{ name: "Login" }] });
        },
      },
    ]);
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

    fetchChats()
      .then((freshChats) => {
        // Make sure freshChats is an array and update state
        if (Array.isArray(freshChats)) {
          setChats(freshChats);
        }
      })
      .finally(() => setRefreshing(false));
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
    <LinearGradient
      colors={["#f7f9fc", "#e8f0ff", "#d9e6ff"]}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" backgroundColor="#6C63FF" />

      {/* Header with Profile */}
      <LinearGradient
        colors={["#6C63FF", "#4A40EE"]}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={styles.headerContent}>
          <View style={styles.profileContainer}>
            <View style={styles.avatarContainer}>
              {user?.profileImage ? (
                <Image
                  source={{ uri: user.profileImage }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <MaterialIcons name="person" size={32} color="#6C63FF" />
                </View>
              )}
              <View style={styles.onlineIndicator} />
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.welcomeText}>Welcome back</Text>
              <Text style={styles.username}>{user.username}</Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleLogout}
            style={styles.settingsButton}
          >
            <LinearGradient
              colors={["#ce0f0fff", "#FF8E8E"]}
              style={styles.actionButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons name="log-out" size={24} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Stats Bar */}
      <LinearGradient
        colors={["#ffffff", "#87CEFA", "#9b59b6"]} // white → light sky blue → purple
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.statsContainer}
      >
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{chats.length}</Text>
          <Text style={styles.statLabel}>Conversations</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{connections}</Text>
          <Text style={styles.statLabel}>Connections</Text>
        </View>
      </LinearGradient>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate("NewChat", { user })}
        >
          <LinearGradient
            colors={["#6C63FF", "#4A40EE"]}
            style={styles.actionButtonInner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="add" size={24} color="#fff" />
            <Text style={styles.actionButtonText}>New Chat</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.refreshButton]}
          onPress={onRefresh}
        >
          <Ionicons name="refresh" size={24} color="#6C63FF" />
          <Text style={[styles.actionButtonText, { color: "#6C63FF" }]}>
            Refresh
          </Text>
        </TouchableOpacity>
      </View>

      {/* Chat List Section */}
      <View style={styles.chatSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Conversations</Text>
        </View>

        {chats.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={64} color="#DEE2E6" />
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptySubtitle}>
              Start a new chat to begin messaging
            </Text>
            <TouchableOpacity
              style={styles.emptyActionButton}
              onPress={() => navigation.navigate("NewChat", { user })}
            >
              <Text style={styles.emptyActionText}>Start Chatting</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={chats}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => (
              <View style={styles.chatRow}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => {
                    // 🟢 reset unread count before navigating
                    setChats((prevChats) =>
                      prevChats.map((c) =>
                        c._id === item._id ? { ...c, unreadCount: 0 } : c
                      )
                    );

                    navigation.navigate("ChatRoom", { chat: item, user });
                  }}
                >
                  <ChatItem
                    chat={item}
                    currentUserId={user._id}
                    onPress={() => {
                      setChats((prevChats) =>
                        prevChats.map((c) =>
                          c._id === item._id ? { ...c, unreadCount: 0 } : c
                        )
                      );

                      navigation.navigate("ChatRoom", { chat: item, user });
                    }}
                    onDelete={handleDelete}
                  />
                </TouchableOpacity>
              </View>
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#6C63FF"
              />
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
      <View style={{ margin: 30 }}></View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  profileContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarContainer: {
    position: "relative",
    marginRight: 15,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: "#fff",
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#fff",
  },
  onlineIndicator: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#4CD964",
    borderWidth: 2,
    borderColor: "#6C63FF",
  },
  userInfo: {
    justifyContent: "center",
  },
  welcomeText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 14,
    marginBottom: 4,
  },
  username: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
  },
  settingsButton: {
    width: 44,
    height: 44,

    justifyContent: "center",
    alignItems: "center",
  },

  actionButtonGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },

  statsContainer: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: -20,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    zIndex: 1,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "700",
    color: "#2D3436",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#ADB5BD",
  },
  statDivider: {
    width: 1,
    height: "70%",
    backgroundColor: "#E9ECEF",
    alignSelf: "center",
  },
  actionContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
  },
  actionButton: {
    width: (width - 50) / 2,
  },
  actionButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  refreshButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#6C63FF",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },
  chatSection: {
    flex: 1,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#2D3436",
  },
  unreadBadge: {
    backgroundColor: "#FF6B6B",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  unreadBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  chatRow: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: "hidden",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#ADB5BD",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#CED4DA",
    textAlign: "center",
    marginBottom: 24,
  },
  emptyActionButton: {
    backgroundColor: "#6C63FF",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyActionText: {
    color: "#fff",
    fontWeight: "600",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6C757D",
  },
});
