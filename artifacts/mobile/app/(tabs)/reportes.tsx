import React, { useMemo, useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PERIODOS, Periodo, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function Tarjeta({
  titulo,
  valor,
  bgColor,
  txtColor,
}: {
  titulo: string;
  valor: string;
  bgColor: string;
  txtColor: string;
}) {
  return (
    <View style={[t.tarjeta, { backgroundColor: bgColor }]}>
      <Text style={[t.tarjetaTitulo, { color: txtColor }]}>{titulo}</Text>
      <Text style={[t.tarjetaValor, { color: txtColor }]}>{valor}</Text>
    </View>
  );
}

export default function ReportesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { compras, ventas, filtrarPorPeriodo } = useApp();
  const [periodo, setPeriodo] = useState<Periodo>("mes");

  const datos = useMemo(() => {
    const c = filtrarPorPeriodo(compras, periodo);
    const v = filtrarPorPeriodo(ventas, periodo);
    const invertido = c.reduce((s, x) => s + x.importe, 0);
    const vendido = v.reduce((s, x) => s + x.total, 0);
    const ganancia = vendido - invertido;
    const unidades = v.reduce((s, x) => s + x.cantidad, 0);
    return { invertido, vendido, ganancia, unidades, numCompras: c.length, numVentas: v.length };
  }, [compras, ventas, periodo, filtrarPorPeriodo]);

  const topPad = Platform.OS === "web" ? Math.max(insets.top, 67) : 0;
  const botPad = insets.bottom + (Platform.OS === "web" ? 34 : 80);

  return (
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[s.content, { paddingTop: Platform.OS === "web" ? topPad + 16 : 16, paddingBottom: botPad }]}
    >
      <View style={[s.filtros, { borderBottomColor: colors.border }]}>
        {PERIODOS.map((p) => (
          <TouchableOpacity
            key={p.value}
            style={[s.filtroBtn, { backgroundColor: periodo === p.value ? colors.primary : colors.muted }]}
            onPress={() => setPeriodo(p.value)}
          >
            <Text style={[s.filtroTxt, { color: periodo === p.value ? "#fff" : colors.mutedForeground }]}>
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[s.seccionTitulo, { color: colors.foreground }]}>Resumen financiero</Text>

      <Tarjeta
        titulo="Total Invertido"
        valor={`$${datos.invertido.toFixed(2)}`}
        bgColor={colors.secondary}
        txtColor={colors.secondaryForeground}
      />
      <Tarjeta
        titulo="Total Vendido"
        valor={`$${datos.vendido.toFixed(2)}`}
        bgColor="#E8F5E9"
        txtColor="#1B5E20"
      />
      <Tarjeta
        titulo="Ganancia Estimada"
        valor={`$${datos.ganancia.toFixed(2)}`}
        bgColor={datos.ganancia >= 0 ? "#E8F5E9" : "#FFEBEE"}
        txtColor={datos.ganancia >= 0 ? "#1B5E20" : "#B71C1C"}
      />

      <Text style={[s.seccionTitulo, { color: colors.foreground, marginTop: 24 }]}>Actividad</Text>

      <View style={[s.actividad, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {[
          { label: "Número de compras", val: String(datos.numCompras) },
          { label: "Número de ventas", val: String(datos.numVentas) },
          { label: "Unidades vendidas", val: `${datos.unidades} unid.` },
          {
            label: "Rentabilidad",
            val: datos.invertido > 0
              ? `${((datos.ganancia / datos.invertido) * 100).toFixed(1)}%`
              : "—",
          },
        ].map((fila, i) => (
          <View
            key={fila.label}
            style={[
              s.actFila,
              i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
            ]}
          >
            <Text style={[s.actLabel, { color: colors.mutedForeground }]}>{fila.label}</Text>
            <Text style={[s.actVal, { color: colors.foreground }]}>{fila.val}</Text>
          </View>
        ))}
      </View>

      {datos.vendido > 0 && datos.invertido > 0 && (
        <View style={[s.insight, { backgroundColor: datos.ganancia >= 0 ? "#E8F5E9" : "#FFEBEE", borderColor: datos.ganancia >= 0 ? "#A5D6A7" : "#FFCDD2" }]}>
          <Text style={[s.insightTxt, { color: datos.ganancia >= 0 ? "#1B5E20" : "#B71C1C" }]}>
            {datos.ganancia >= 0
              ? `Por cada $1 invertido, gana $${(datos.ganancia / datos.invertido).toFixed(2)} de ganancia.`
              : `Está perdiendo $${Math.abs(datos.ganancia).toFixed(2)}. Revise sus precios de venta.`}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const t = StyleSheet.create({
  tarjeta: { borderRadius: 16, padding: 22, marginBottom: 12 },
  tarjetaTitulo: { fontSize: 17, fontWeight: "600", marginBottom: 10 },
  tarjetaValor: { fontSize: 36, fontWeight: "800" },
});

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 0 },
  filtros: { flexDirection: "row", gap: 8, paddingVertical: 14, marginBottom: 4 },
  filtroBtn: { flex: 1, alignItems: "center", borderRadius: 10, paddingVertical: 10 },
  filtroTxt: { fontSize: 15, fontWeight: "600" },
  seccionTitulo: { fontSize: 20, fontWeight: "700", marginBottom: 14, marginTop: 4 },
  actividad: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  actFila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 18 },
  actLabel: { fontSize: 17 },
  actVal: { fontSize: 18, fontWeight: "700" },
  insight: { borderRadius: 14, padding: 18, marginTop: 16, borderWidth: 1 },
  insightTxt: { fontSize: 17, lineHeight: 24 },
});
