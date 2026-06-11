import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export default function TabLayout() {
  const colors = useColors();
  const isWeb = Platform.OS === "web";

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        headerShown: true,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: {
          fontSize: 20,
          fontWeight: "700" as const,
          color: colors.foreground,
        },
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: isWeb ? 84 : 68,
          paddingBottom: isWeb ? 18 : 10,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600" as const,
        },
        tabBarBackground: () => (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarLabel: "Inicio",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={size ?? 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="ingredientes"
        options={{
          title: "Ingredientes",
          tabBarLabel: "Ingredientes",
          tabBarIcon: ({ color, size }) => (
            <Feather name="package" size={size ?? 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="recetas"
        options={{
          title: "Recetas",
          tabBarLabel: "Recetas",
          tabBarIcon: ({ color, size }) => (
            <Feather name="book" size={size ?? 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="compras"
        options={{
          title: "Compras",
          tabBarLabel: "Compras",
          tabBarIcon: ({ color, size }) => (
            <Feather name="shopping-cart" size={size ?? 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="ventas"
        options={{
          title: "Ventas",
          tabBarLabel: "Ventas",
          tabBarIcon: ({ color, size }) => (
            <Feather name="dollar-sign" size={size ?? 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="reportes"
        options={{
          title: "Reportes",
          tabBarLabel: "Reportes",
          tabBarIcon: ({ color, size }) => (
            <Feather name="bar-chart-2" size={size ?? 22} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
