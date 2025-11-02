import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function MessageBubble({ message, isOwn }) {
  return (
    <View style={[styles.bubble, isOwn ? styles.right : styles.left]}>
      <Text>{message.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    padding: 10,
    marginVertical: 5,
    maxWidth: "75%",
    borderRadius: 10,
  },
  left: {
    backgroundColor: "#eee",
    alignSelf: "flex-start",
  },
  right: {
    backgroundColor: "#dcf8c6",
    alignSelf: "flex-end",
  },
});
