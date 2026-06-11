import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function RecetasScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { recetas, eliminarReceta, calcularCosto } = useApp();
  const bottomPad = insets.bottom + (Platform.OS === "web" ? 34 : 80);

  function confirmarEliminar(id: string, nombre: string) {
    Alert.alert(
      "Eliminar receta",
      `¿Eliminar "${nombre}"? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar", style: "destructive",
          onPress: async () => {
            await eliminarReceta(id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  }

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={recetas}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 80, gap: 12 }}
        ListEmptyComponent={
          <View style={s.vacio}>
            <Feather name="book" size={56} color={colors.mutedForeground} />
            <Text style={[s.vacioTxt, { color: colors.mutedForeground }]}>No hay recetas</Text>
            <Text style={[s.vacioSub, { color: colors.mutedForeground }]}>
              Pulse el botón para crear una nueva receta
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const costo = calcularCosto(item);
          return (
            <TouchableOpacity
              style={[s.item, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push(`/receta/${item.id}`)}
              activeOpacity={0.75}
            >
              <View style={s.itemTop}>
                <Text style={[s.itemNombre, { color: colors.foreground }]}>{item.nombre}</Text>
                <View style={s.itemBotones}>
                  <TouchableOpacity
                    style={[s.btnIcono, { backgroundColor: colors.secondary }]}
                    onPress={() => router.push(`/receta/${item.id}`)}
                  >
                    <Feather name="edit-2" size={22} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.btnIcono, { backgroundColor: "#FFEBEE" }]}
                    onPress={() => confirmarEliminar(item.id, item.nombre)}
                  >
                    <Feather name="trash-2" size={22} color={colors.destructive} />
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={[s.itemSub, { color: colors.mutedForeground }]}>
                Produce: {item.cantidadProducida} unidades · {item.ingredientes.length} ingredientes
              </Text>
              {costo.ok ? (
                <View style={[s.costoTag, { backgroundColor: colors.secondary }]}>
                  <Text style={[s.costoTxt, { color: colors.primary }]}>
                    Costo total: ${costo.total.toFixed(2)} · Por unidad: ${costo.porUnidad.toFixed(2)}
                  </Text>
                </View>
              ) : (
                <View style={[s.costoTag, { backgroundColor: "#FFF3E0" }]}>
                  <Feather name="alert-circle" size={16} color="#E65100" />
                  <Text style={[s.costoTxt, { color: "#E65100" }]}>{costo.error}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />

      <View style={[s.footer, { bottom: bottomPad, paddingHorizontal: 16 }]}>
        <TouchableOpacity
          style={[s.btnPrincipal, { backgroundColor: colors.primary }]}
          onPress={() => router.push("/receta/nueva")}
        >
          <Feather name="plus" size={26} color="#fff" />
          <Text style={s.btnPrincipalTxt}>Nueva Receta</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  vacio: { alignItems: "center", paddingTop: 80, gap: 12 },
  vacioTxt: { fontSize: 20, fontWeight: "600" },
  vacioSub: { fontSize: 16, textAlign: "center" },
  item: { borderRadius: 14, padding: 16, borderWidth: 1 },
  itemTop: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  itemNombre: { fontSize: 20, fontWeight: "700", flex: 1 },
  itemBotones: { flexDirection: "row", gap: 10 },
  btnIcono: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  itemSub: { fontSize: 16, marginBottom: 8 },
  costoTag: {
    flexDirection: "row", alignItems: "center", borderRadius: 8, paddingVertical: 8,
    paddingHorizontal: 12, gap: 6,
  },
  costoTxt: { fontSize: 15, fontWeight: "600", flex: 1 },
  footer: { position: "absolute", left: 0, right: 0 },
  btnPrincipal: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    borderRadius: 16, height: 62, gap: 10,
  },
  btnPrincipalTxt: { color: "#fff", fontSize: 20, fontWeight: "700" },
});
