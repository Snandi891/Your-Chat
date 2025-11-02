// RegisterScreen.js
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
  Easing,
  ScrollView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { API_URL } from "../config/env";
import { MotiView, MotiText } from "moti";

const { width, height } = Dimensions.get("window");

export default function RegisterScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [focusedInput, setFocusedInput] = useState(null);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Refs
  const uploadLinkRef = useRef(null);

  useEffect(() => {
    // Entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideUpAnim, {
        toValue: 0,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        aspect: [1, 1],
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        setImage(result.assets[0].uri);
      }
    } catch (err) {
      console.log("Image pick error:", err);
    }
  };

  const uploadToCloudinary = async () => {
    try {
      const formData = new FormData();
      formData.append("file", {
        uri: image,
        name: "profile.jpg",
        type: "image/jpeg",
      });
      formData.append("upload_preset", "chattingapp-user");

      const res = await axios.post(
        "https://api.cloudinary.com/v1_1/dx83znfiy/image/upload",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      return res.data.secure_url;
    } catch (err) {
      throw new Error("Image upload failed. Please try again.");
    }
  };

  const handleRegister = async () => {
    if (!username || !email || !password) {
      Alert.alert("Error", "All fields are required");
      return;
    }

    try {
      setUploading(true);

      // Animate progress bar
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start();

      let imageUrl = null;
      if (image) imageUrl = await uploadToCloudinary();

      const res = await axios.post(`${API_URL}/auth/register`, {
        username,
        email,
        password,
        profileImage: imageUrl,
      });

      const user = res?.data?.user;
      if (!user) throw new Error("Server error: No user data returned.");

      await AsyncStorage.setItem("user", JSON.stringify(user));
      navigation.reset({
        index: 0,
        routes: [{ name: "Chats", params: { user } }],
      });
    } catch (err) {
      console.log("Registration error:", err);
      Alert.alert(
        "Register Failed",
        err?.response?.data?.message || err.message
      );
    } finally {
      setUploading(false);
      progressAnim.setValue(0);
    }
  };

  const onUploadLinkPress = () => {
    pickImage();
  };

  return (
    <View style={styles.container}>
      {/* Animated Background Elements */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeAnim }]}>
        <LinearGradient
          colors={["#070001ff", "#1d020cff", "#24022cff"]}
          style={StyleSheet.absoluteFill}
        />

        {/* Animated particles */}
        {[...Array(15)].map((_, i) => (
          <MotiView
            key={i}
            from={{
              opacity: 0.2,
              translateY: 0,
              translateX: 0,
            }}
            animate={{
              opacity: 0.4,
              translateY: Math.random() * 100 - 50,
              translateX: Math.random() * 100 - 50,
            }}
            transition={{
              type: "timing",
              duration: 3000 + Math.random() * 2000,
              delay: i * 200,
              repeatReverse: true,
              repeat: Infinity,
            }}
            style={[
              styles.particle,
              {
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                width: Math.random() * 5 + 2,
                height: Math.random() * 5 + 2,
              },
            ]}
          />
        ))}

        {/* Floating gradient orbs */}
        <MotiView
          from={{
            translateY: 0,
            translateX: 0,
          }}
          animate={{
            translateY: -20,
            translateX: 10,
          }}
          transition={{
            type: "timing",
            duration: 10000,
            repeatReverse: true,
            repeat: Infinity,
          }}
          style={[
            styles.orb,
            {
              width: 200,
              height: 200,
              top: -50,
              left: -50,
            },
          ]}
        >
          <LinearGradient
            colors={["rgba(255,154,158,0.2)", "rgba(250,208,196,0.15)"]}
            style={StyleSheet.absoluteFill}
          />
        </MotiView>

        <MotiView
          from={{
            translateY: 0,
            translateX: 0,
          }}
          animate={{
            translateY: 15,
            translateX: -15,
          }}
          transition={{
            type: "timing",
            duration: 12000,
            repeatReverse: true,
            repeat: Infinity,
          }}
          style={[
            styles.orb,
            {
              width: 150,
              height: 150,
              bottom: 100,
              right: -30,
            },
          ]}
        >
          <LinearGradient
            colors={["rgba(168,202,186,0.2)", "rgba(93,152,179,0.15)"]}
            style={StyleSheet.absoluteFill}
          />
        </MotiView>
      </Animated.View>

      {/* Blur overlay for extra softness */}
      <BlurView intensity={15} tint="dark" style={StyleSheet.absoluteFill} />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          style={[
            styles.cardWrapper,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideUpAnim }],
            },
          ]}
        >
          <View style={styles.card}>
            {/* Logo/Brand */}
            <MotiView
              from={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "timing", duration: 600 }}
              style={styles.logoContainer}
            >
              <LinearGradient
                colors={["#ff9a9e", "#fad0c4"]}
                style={styles.logo}
              >
                <Text style={styles.logoText}>C</Text>
              </LinearGradient>
              <MotiText
                from={{ opacity: 0, translateY: 10 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: "timing", duration: 600, delay: 100 }}
                style={styles.brandText}
              >
                ChatSphere
              </MotiText>
            </MotiView>

            <MotiText
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: "timing", duration: 600, delay: 200 }}
              style={styles.title}
            >
              Create Your Account
            </MotiText>

            <View style={styles.inputContainer}>
              <MotiView
                from={{ opacity: 0, translateX: -20 }}
                animate={{ opacity: 1, translateX: 0 }}
                transition={{ type: "timing", duration: 500, delay: 300 }}
                style={styles.inputWrapper}
              >
                <TextInput
                  style={[
                    styles.input,
                    focusedInput === "username" && styles.inputFocused,
                  ]}
                  placeholder="Username"
                  placeholderTextColor="#aaa"
                  value={username}
                  onChangeText={setUsername}
                  onFocus={() => setFocusedInput("username")}
                  onBlur={() => setFocusedInput(null)}
                />
                {focusedInput === "username" && (
                  <MotiView
                    from={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ type: "timing", duration: 300 }}
                    style={styles.inputHighlight}
                  />
                )}
              </MotiView>

              <MotiView
                from={{ opacity: 0, translateX: -20 }}
                animate={{ opacity: 1, translateX: 0 }}
                transition={{ type: "timing", duration: 500, delay: 500 }}
                style={styles.inputWrapper}
              >
                <TextInput
                  style={[
                    styles.input,
                    focusedInput === "email" && styles.inputFocused,
                  ]}
                  placeholder="Email"
                  placeholderTextColor="#aaa"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedInput("email")}
                  onBlur={() => setFocusedInput(null)}
                />
                {focusedInput === "email" && (
                  <MotiView
                    from={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ type: "timing", duration: 300 }}
                    style={styles.inputHighlight}
                  />
                )}
              </MotiView>

              <MotiView
                from={{ opacity: 0, translateX: -20 }}
                animate={{ opacity: 1, translateX: 0 }}
                transition={{ type: "timing", duration: 500, delay: 700 }}
                style={styles.inputWrapper}
              >
                <TextInput
                  style={[
                    styles.input,
                    focusedInput === "password" && styles.inputFocused,
                  ]}
                  placeholder="Password"
                  placeholderTextColor="#aaa"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedInput("password")}
                  onBlur={() => setFocusedInput(null)}
                />
                {focusedInput === "password" && (
                  <MotiView
                    from={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ type: "timing", duration: 300 }}
                    style={styles.inputHighlight}
                  />
                )}
              </MotiView>
            </View>

            {image && (
              <MotiView
                from={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", delay: 600 }}
                style={styles.imageContainer}
              >
                <Image source={{ uri: image }} style={styles.preview} />
              </MotiView>
            )}

            <MotiView
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: "timing", duration: 600, delay: 700 }}
              style={{ alignItems: "center", marginTop: 6 }}
            >
              <TouchableOpacity onPress={onUploadLinkPress} activeOpacity={0.8}>
                <LinearGradient
                  colors={["#ff9a9e", "#fad0c4"]}
                  style={styles.uploadButton}
                >
                  <Text style={styles.uploadButtonText}>
                    Upload Profile Image
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </MotiView>

            {/* Register button */}
            <MotiView
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: "timing", duration: 600, delay: 800 }}
              style={styles.buttonWrapper}
            >
              <TouchableOpacity
                onPress={handleRegister}
                disabled={uploading}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={["#ff9a9e", "#fad0c4"]}
                  style={styles.buttonInner}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {uploading ? (
                    <ActivityIndicator color="#111" />
                  ) : (
                    <Text style={styles.buttonText}>Create Account</Text>
                  )}
                </LinearGradient>

                {/* Progress bar */}
                {uploading && (
                  <Animated.View
                    style={[
                      styles.progressBar,
                      {
                        width: progressAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0%", "100%"],
                        }),
                      },
                    ]}
                  />
                )}
              </TouchableOpacity>
            </MotiView>

            <MotiView
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: "timing", duration: 600, delay: 900 }}
              style={styles.footer}
            >
              <Text style={styles.footerText}>Already have an account?</Text>
              <TouchableOpacity onPress={() => navigation.navigate("Login")}>
                <Text style={styles.footerLink}> Sign In</Text>
              </TouchableOpacity>
            </MotiView>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

/* ---------- Styles ---------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0c29",
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 20,
  },
  cardWrapper: {
    width: "100%",
    paddingHorizontal: 20,
    alignItems: "center",
    zIndex: 2,
  },
  card: {
    width: width * 0.9,
    maxWidth: 450,
    padding: 30,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    overflow: "hidden",
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  logo: {
    width: 70,
    height: 70,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
    transform: [{ rotate: "45deg" }],
  },
  logoText: {
    color: "white",
    fontSize: 32,
    fontWeight: "bold",
    transform: [{ rotate: "-45deg" }],
  },
  brandText: {
    color: "white",
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#fff",
    textAlign: "center",
    marginBottom: 25,
    letterSpacing: 0.5,
  },
  inputContainer: {
    width: "100%",
    marginBottom: 15,
  },
  inputWrapper: {
    marginBottom: 20,
    position: "relative",
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#fff",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    fontSize: 16,
    zIndex: 1,
  },
  inputFocused: {
    borderColor: "rgba(255, 154, 158, 0.3)",
  },
  inputHighlight: {
    position: "absolute",
    bottom: 0,
    left: 0,
    height: 2,
    backgroundColor: "#ff9a9e",
    borderRadius: 2,
  },
  imageContainer: {
    alignSelf: "center",
    marginVertical: 10,
  },
  preview: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  uploadButton: {
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 20,
    marginTop: 10,
  },
  uploadButtonText: {
    color: "white",
    fontWeight: "600",
    textAlign: "center",
  },
  buttonWrapper: {
    marginTop: 20,
    borderRadius: 16,
    overflow: "hidden",
    width: "100%",
    alignSelf: "center",
    shadowColor: "rgba(255, 154, 158, 0.5)",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  buttonInner: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  progressBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    height: 3,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  buttonText: {
    color: "#111",
    textAlign: "center",
    fontWeight: "700",
    fontSize: 16,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  footerText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 14,
  },
  footerLink: {
    color: "#ff9a9e",
    fontWeight: "600",
    fontSize: 14,
  },
  particle: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: 50,
  },
  orb: {
    position: "absolute",
    borderRadius: 100,
    opacity: 0.6,
  },
});
