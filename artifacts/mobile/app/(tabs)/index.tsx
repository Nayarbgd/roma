import React, { useMemo } from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function MetricaCard({
  titulo,
  valor,
  color,
  textColor,
}: {
  titulo: string;
  valor: string;
  color: string;
  textColor: string;
}) {
  const colors = useColors();
  return (
    <View style={[s.card, { backgroundColor: color, borderColor: colors.border }]}>
      <Text style={[s.cardTitulo, { color: textColor }]}>{titulo}</Text>
      <Text style={[s.cardValor, { color: textColor }]}>{valor}</Text>
    </View>
  );
}

function formatMoney(n: number) {
  return `$${n.toFixed(2)}`;
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { compras, ventas, filtrarPorPeriodo } = useApp();

  const hoy = useMemo(() => {
    const c = filtrarPorPeriodo(compras, "dia");
    const v = filtrarPorPeriodo(ventas, "dia");
    const inversion = c.reduce((s, x) => s + x.importe, 0);
    const totalVentas = v.reduce((s, x) => s + x.total, 0);
    const ganancia = totalVentas - inversion;
    const produccion = v.reduce((s, x) => s + x.cantidad, 0);
    return { inversion, totalVentas, ganancia, produccion };
  }, [compras, ventas, filtrarPorPeriodo]);

  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;

  return (
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        s.content,
        {
          paddingTop: Platform.OS === "web" ? topPad + 16 : 20,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 80),
        },
      ]}
    >
      <Text style={[s.titulo, { color: colors.primary }]}>Control Dulcería</Text>
      <Text style={[s.subtitulo, { color: colors.mutedForeground }]}>Resumen de hoy</Text>

      <View style={s.grilla}>
        <MetricaCard
          titulo="Inversión del día"
          valor={formatMoney(hoy.inversion)}
          color={colors.secondary}
          textColor={colors.secondaryForeground}
        />
        <MetricaCard
          titulo="Ventas del día"
          valor={formatMoney(hoy.totalVentas)}
          color="#E8F5E9"
          textColor="#1B5E20"
        />
        <MetricaCard
          titulo="Ganancia estimada"
          valor={formatMoney(hoy.ganancia)}
          color={hoy.ganancia >= 0 ? "#E8F5E9" : "#FFEBEE"}
          textColor={hoy.ganancia >= 0 ? "#1B5E20" : "#B71C1C"}
        />
        <MetricaCard
          titulo="Producción del día"
          valor={`${hoy.produccion} unidades`}
          color="#FFF3E0"
          textColor="#E65100"
        />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 18 },
  titulo: { fontSize: 30, fontWeight: "800", marginBottom: 4 },
  subtitulo: { fontSize: 18, marginBottom: 24 },
  grilla: { gap: 14 },
  card: {
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
  },
  cardTitulo: { fontSize: 17, fontWeight: "600", marginBottom: 10 },
  cardValor: { fontSize: 34, fontWeight: "800" },
});
