import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PERIODOS, Periodo, Venta, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function formatFecha(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es", { day: "2-digit", month: "short", year: "numeric" });
}

export default function VentasScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { recetas, ventas, agregarVenta, eliminarVenta, filtrarPorPeriodo } = useApp();

  const [periodo, setPeriodo] = useState<Periodo>("dia");
  const [modalVisible, setModalVisible] = useState(false);
  const [recetaModal, setRecetaModal] = useState(false);
  const [recetaSelec, setRecetaSelec] = useState("");
  const [cantTexto, setCantTexto] = useState("");
  const [precioTexto, setPrecioTexto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const lista = useMemo(() => filtrarPorPeriodo(ventas, periodo), [ventas, periodo, filtrarPorPeriodo]);
  const totalPeriodo = useMemo(() => lista.reduce((s, v) => s + v.total, 0), [lista]);

  function abrirModal() {
    setRecetaSelec("");
    setCantTexto("");
    setPrecioTexto("");
    setError("");
    setModalVisible(true);
  }

  async function guardar() {
    if (!recetaSelec) { setError("Seleccione un producto"); return; }
    const cant = parseFloat(cantTexto.replace(",", "."));
    const precio = parseFloat(precioTexto.replace(",", "."));
    if (isNaN(cant) || cant <= 0) { setError("Escriba una cantidad válida"); return; }
    if (isNaN(precio) || precio <= 0) { setError("Escriba un precio de venta válido"); return; }
    setGuardando(true);
    try {
      const datos: Omit<Venta, "id"> = {
        fecha: new Date().toISOString(),
        recetaId: recetaSelec,
        cantidad: cant,
        precioVenta: precio,
        total: cant * precio,
      };
      await agregarVenta(datos);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalVisible(false);
    } finally {
      setGuardando(false);
    }
  }

  function confirmarEliminar(id: string) {
    Alert.alert("Eliminar venta", "¿Eliminar este registro?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => eliminarVenta(id) },
    ]);
  }

  const bottomPad = insets.bottom + (Platform.OS === "web" ? 34 : 80);
  const recetaNombre = (id: string) => recetas.find((r) => r.id === id)?.nombre ?? "Desconocido";

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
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

      <View style={[s.resumen, { backgroundColor: "#E8F5E9", borderBottomColor: colors.border }]}>
        <Text style={[s.resumenLabel, { color: "#2E7D32" }]}>Total vendido</Text>
        <Text style={[s.resumenValor, { color: "#1B5E20" }]}>${totalPeriodo.toFixed(2)}</Text>
      </View>

      <FlatList
        data={lista}
        keyExtractor={(v) => v.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 80, gap: 10 }}
        ListEmptyComponent={
          <View style={s.vacio}>
            <Feather name="dollar-sign" size={52} color={colors.mutedForeground} />
            <Text style={[s.vacioTxt, { color: colors.mutedForeground }]}>Sin ventas en este período</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[s.item, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.itemNombre, { color: colors.foreground }]}>{recetaNombre(item.recetaId)}</Text>
              <Text style={[s.itemSub, { color: colors.mutedForeground }]}>
                {formatFecha(item.fecha)} · {item.cantidad} unid. × ${item.precioVenta.toFixed(2)}
              </Text>
            </View>
            <View style={s.itemDer}>
              <Text style={[s.itemTotal, { color: "#1B5E20" }]}>${item.total.toFixed(2)}</Text>
              <TouchableOpacity onPress={() => confirmarEliminar(item.id)}>
                <Feather name="trash-2" size={22} color={colors.destructive} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <View style={[s.footer, { bottom: bottomPad, paddingHorizontal: 16 }]}>
        <TouchableOpacity style={[s.btnPrincipal, { backgroundColor: "#16A34A" }]} onPress={abrirModal}>
          <Feather name="plus" size={26} color="#fff" />
          <Text style={s.btnPrincipalTxt}>Registrar Venta</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={[s.modal, { backgroundColor: colors.background }]}>
          <View style={[s.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[s.modalTitulo, { color: colors.foreground }]}>Registrar Venta</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Feather name="x" size={28} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={s.modalBody} keyboardShouldPersistTaps="handled">
            {!!error && (
              <View style={[s.errorBox, { backgroundColor: "#FFEBEE" }]}>
                <Feather name="alert-circle" size={20} color={colors.destructive} />
                <Text style={[s.errorTxt, { color: colors.destructive }]}>{error}</Text>
              </View>
            )}

            <Text style={[s.label, { color: colors.foreground }]}>Producto (receta)</Text>
            <TouchableOpacity
              style={[s.selector, { backgroundColor: colors.input, borderColor: colors.border }]}
              onPress={() => setRecetaModal(true)}
            >
              <Text style={[s.selectorTxt, { color: recetaSelec ? colors.foreground : colors.mutedForeground }]}>
                {recetaSelec ? recetaNombre(recetaSelec) : "Seleccionar producto..."}
              </Text>
              <Feather name="chevron-down" size={22} color={colors.mutedForeground} />
            </TouchableOpacity>

            <Text style={[s.label, { color: colors.foreground }]}>Cantidad vendida</Text>
            <TextInput
              style={[s.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
              value={cantTexto}
              onChangeText={(t) => { setCantTexto(t); setError(""); }}
              placeholder="Ej: 10"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
            />

            <Text style={[s.label, { color: colors.foreground }]}>Precio de venta por unidad ($)</Text>
            <TextInput
              style={[s.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
              value={precioTexto}
              onChangeText={(t) => { setPrecioTexto(t); setError(""); }}
              placeholder="Ej: 1.50"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
            />

            {cantTexto && precioTexto && !isNaN(parseFloat(cantTexto)) && !isNaN(parseFloat(precioTexto)) && (
              <View style={[s.previewTotal, { backgroundColor: "#E8F5E9" }]}>
                <Text style={{ color: "#2E7D32", fontSize: 17 }}>Total a registrar: </Text>
                <Text style={{ color: "#1B5E20", fontSize: 22, fontWeight: "800" }}>
                  ${(parseFloat(cantTexto) * parseFloat(precioTexto)).toFixed(2)}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[s.btnGuardar, { backgroundColor: guardando ? colors.mutedForeground : "#16A34A" }]}
              onPress={guardar}
              disabled={guardando}
            >
              <Text style={s.btnGuardarTxt}>{guardando ? "Guardando..." : "Guardar Venta"}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={recetaModal} animationType="slide" presentationStyle="pageSheet" transparent>
        <View style={s.pickerOverlay}>
          <View style={[s.pickerBox, { backgroundColor: colors.card }]}>
            <Text style={[s.pickerTitulo, { color: colors.foreground }]}>Seleccionar producto</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              {recetas.length === 0 ? (
                <Text style={[s.errorTxt, { color: colors.mutedForeground, padding: 16 }]}>
                  No hay recetas. Créalas primero en la pestaña Recetas.
                </Text>
              ) : (
                recetas.map((r) => (
                  <TouchableOpacity
                    key={r.id}
                    style={[s.pickerOpt, { backgroundColor: recetaSelec === r.id ? colors.secondary : "transparent" }]}
                    onPress={() => { setRecetaSelec(r.id); setRecetaModal(false); setError(""); }}
                  >
                    <Text style={[s.pickerOptTxt, { color: recetaSelec === r.id ? colors.primary : colors.foreground }]}>
                      {r.nombre}
                    </Text>
                    {recetaSelec === r.id && <Feather name="check" size={22} color={colors.primary} />}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity
              style={[s.btnCancelar, { borderColor: colors.border, marginTop: 12 }]}
              onPress={() => setRecetaModal(false)}
            >
              <Text style={[s.btnCancelarTxt, { color: colors.mutedForeground }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  filtros: { flexDirection: "row", gap: 8, padding: 14, borderBottomWidth: 1 },
  filtroBtn: { flex: 1, alignItems: "center", borderRadius: 10, paddingVertical: 10 },
  filtroTxt: { fontSize: 15, fontWeight: "600" },
  resumen: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1,
  },
  resumenLabel: { fontSize: 17, fontWeight: "600" },
  resumenValor: { fontSize: 22, fontWeight: "800" },
  vacio: { alignItems: "center", paddingTop: 60, gap: 12 },
  vacioTxt: { fontSize: 18, fontWeight: "600", textAlign: "center" },
  item: { borderRadius: 14, padding: 16, borderWidth: 1, flexDirection: "row", alignItems: "center" },
  itemNombre: { fontSize: 18, fontWeight: "700", marginBottom: 4 },
  itemSub: { fontSize: 15 },
  itemDer: { alignItems: "flex-end", gap: 8 },
  itemTotal: { fontSize: 18, fontWeight: "800" },
  footer: { position: "absolute", left: 0, right: 0 },
  btnPrincipal: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    borderRadius: 16, height: 62, gap: 10,
  },
  btnPrincipalTxt: { color: "#fff", fontSize: 20, fontWeight: "700" },
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: 20, paddingTop: 24, borderBottomWidth: 1,
  },
  modalTitulo: { fontSize: 22, fontWeight: "700" },
  modalBody: { padding: 20, gap: 8, paddingBottom: 60 },
  label: { fontSize: 18, fontWeight: "600", marginTop: 12 },
  input: { height: 58, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, fontSize: 18, marginTop: 6 },
  selector: {
    height: 58, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6,
  },
  selectorTxt: { fontSize: 18 },
  btnGuardar: { height: 62, borderRadius: 16, alignItems: "center", justifyContent: "center", marginTop: 24 },
  btnGuardarTxt: { color: "#fff", fontSize: 20, fontWeight: "700" },
  errorBox: { borderRadius: 10, padding: 14, flexDirection: "row", alignItems: "center", gap: 10 },
  errorTxt: { fontSize: 16, flex: 1 },
  previewTotal: { borderRadius: 12, padding: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  pickerOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  pickerBox: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  pickerTitulo: { fontSize: 20, fontWeight: "700", marginBottom: 16, textAlign: "center" },
  pickerOpt: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: 16, paddingHorizontal: 16, borderRadius: 12, marginBottom: 4,
  },
  pickerOptTxt: { fontSize: 20, fontWeight: "600" },
  btnCancelar: { borderRadius: 12, borderWidth: 1, alignItems: "center", padding: 16 },
  btnCancelarTxt: { fontSize: 18, fontWeight: "600" },
});
