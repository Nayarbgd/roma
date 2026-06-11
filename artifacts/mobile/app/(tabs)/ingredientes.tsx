import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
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

import { Ingrediente, UNIDADES, Unidad, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const EMPTY: Omit<Ingrediente, "id"> = { nombre: "", precio: 0, unidad: "unidad" };

export default function IngredientesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { ingredientes, agregarIngrediente, editarIngrediente, eliminarIngrediente } = useApp();

  const [modalVisible, setModalVisible] = useState(false);
  const [editando, setEditando] = useState<Ingrediente | null>(null);
  const [form, setForm] = useState<Omit<Ingrediente, "id">>(EMPTY);
  const [precioTexto, setPrecioTexto] = useState("");
  const [unidadModal, setUnidadModal] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  function abrirNuevo() {
    setEditando(null);
    setForm(EMPTY);
    setPrecioTexto("");
    setError("");
    setModalVisible(true);
  }

  function abrirEditar(ing: Ingrediente) {
    setEditando(ing);
    setForm({ nombre: ing.nombre, precio: ing.precio, unidad: ing.unidad });
    setPrecioTexto(ing.precio > 0 ? ing.precio.toString() : "");
    setError("");
    setModalVisible(true);
  }

  async function guardar() {
    if (!form.nombre.trim()) { setError("Escriba el nombre del ingrediente"); return; }
    const precio = parseFloat(precioTexto.replace(",", "."));
    if (isNaN(precio) || precio <= 0) { setError("Escriba un precio válido mayor a 0"); return; }
    setGuardando(true);
    try {
      const datos = { ...form, precio };
      if (editando) {
        await editarIngrediente(editando.id, datos);
      } else {
        await agregarIngrediente(datos);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalVisible(false);
    } finally {
      setGuardando(false);
    }
  }

  function confirmarEliminar(ing: Ingrediente) {
    Alert.alert(
      "Eliminar ingrediente",
      `¿Eliminar "${ing.nombre}"? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar", style: "destructive",
          onPress: async () => {
            await eliminarIngrediente(ing.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  }

  const bottomPad = insets.bottom + (Platform.OS === "web" ? 34 : 80);

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={ingredientes}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 80, gap: 12 }}
        ListEmptyComponent={
          <View style={s.vacio}>
            <Feather name="package" size={56} color={colors.mutedForeground} />
            <Text style={[s.vacioTxt, { color: colors.mutedForeground }]}>No hay ingredientes</Text>
            <Text style={[s.vacioSub, { color: colors.mutedForeground }]}>Pulse el botón para agregar uno</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[s.item, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={s.itemInfo}>
              <Text style={[s.itemNombre, { color: colors.foreground }]}>{item.nombre}</Text>
              <Text style={[s.itemDetalle, { color: colors.mutedForeground }]}>
                ${item.precio.toFixed(2)} / {item.unidad}
              </Text>
            </View>
            <View style={s.itemBotones}>
              <TouchableOpacity
                style={[s.btnIcono, { backgroundColor: colors.secondary }]}
                onPress={() => abrirEditar(item)}
              >
                <Feather name="edit-2" size={22} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.btnIcono, { backgroundColor: "#FFEBEE" }]}
                onPress={() => confirmarEliminar(item)}
              >
                <Feather name="trash-2" size={22} color={colors.destructive} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <View style={[s.footer, { bottom: bottomPad, paddingHorizontal: 16 }]}>
        <TouchableOpacity style={[s.btnPrincipal, { backgroundColor: colors.primary }]} onPress={abrirNuevo}>
          <Feather name="plus" size={26} color="#fff" />
          <Text style={s.btnPrincipalTxt}>Agregar Ingrediente</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={[s.modal, { backgroundColor: colors.background }]}>
          <View style={[s.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[s.modalTitulo, { color: colors.foreground }]}>
              {editando ? "Editar Ingrediente" : "Nuevo Ingrediente"}
            </Text>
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

            <Text style={[s.label, { color: colors.foreground }]}>Nombre del ingrediente</Text>
            <TextInput
              style={[s.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
              value={form.nombre}
              onChangeText={(t) => { setForm((f) => ({ ...f, nombre: t })); setError(""); }}
              placeholder="Ej: Harina, Azúcar..."
              placeholderTextColor={colors.mutedForeground}
            />

            <Text style={[s.label, { color: colors.foreground }]}>Precio actual</Text>
            <TextInput
              style={[s.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
              value={precioTexto}
              onChangeText={(t) => { setPrecioTexto(t); setError(""); }}
              placeholder="Ej: 2.50"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
            />

            <Text style={[s.label, { color: colors.foreground }]}>Unidad de medida</Text>
            <TouchableOpacity
              style={[s.selector, { backgroundColor: colors.input, borderColor: colors.border }]}
              onPress={() => setUnidadModal(true)}
            >
              <Text style={[s.selectorTxt, { color: colors.foreground }]}>{form.unidad}</Text>
              <Feather name="chevron-down" size={22} color={colors.mutedForeground} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[s.btnGuardar, { backgroundColor: guardando ? colors.mutedForeground : colors.primary }]}
              onPress={guardar}
              disabled={guardando}
            >
              <Text style={s.btnGuardarTxt}>{guardando ? "Guardando..." : "Guardar"}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={unidadModal} animationType="slide" presentationStyle="pageSheet" transparent>
        <View style={s.pickerOverlay}>
          <View style={[s.pickerBox, { backgroundColor: colors.card }]}>
            <Text style={[s.pickerTitulo, { color: colors.foreground }]}>Seleccionar unidad</Text>
            {UNIDADES.map((u) => (
              <TouchableOpacity
                key={u}
                style={[s.pickerOpt, { backgroundColor: form.unidad === u ? colors.secondary : "transparent" }]}
                onPress={() => { setForm((f) => ({ ...f, unidad: u as Unidad })); setUnidadModal(false); }}
              >
                <Text style={[s.pickerOptTxt, { color: form.unidad === u ? colors.primary : colors.foreground }]}>{u}</Text>
                {form.unidad === u && <Feather name="check" size={22} color={colors.primary} />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={[s.btnCancelar, { borderColor: colors.border }]} onPress={() => setUnidadModal(false)}>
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
  vacio: { alignItems: "center", paddingTop: 80, gap: 12 },
  vacioTxt: { fontSize: 20, fontWeight: "600" },
  vacioSub: { fontSize: 16, textAlign: "center" },
  item: { borderRadius: 14, padding: 16, borderWidth: 1, flexDirection: "row", alignItems: "center" },
  itemInfo: { flex: 1 },
  itemNombre: { fontSize: 20, fontWeight: "700", marginBottom: 4 },
  itemDetalle: { fontSize: 17 },
  itemBotones: { flexDirection: "row", gap: 10 },
  btnIcono: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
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
  input: {
    height: 58, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16,
    fontSize: 18, marginTop: 6,
  },
  selector: {
    height: 58, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6,
  },
  selectorTxt: { fontSize: 18 },
  btnGuardar: {
    height: 62, borderRadius: 16, alignItems: "center", justifyContent: "center", marginTop: 24,
  },
  btnGuardarTxt: { color: "#fff", fontSize: 20, fontWeight: "700" },
  errorBox: { borderRadius: 10, padding: 14, flexDirection: "row", alignItems: "center", gap: 10 },
  errorTxt: { fontSize: 16, flex: 1 },
  pickerOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  pickerBox: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  pickerTitulo: { fontSize: 20, fontWeight: "700", marginBottom: 16, textAlign: "center" },
  pickerOpt: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: 16, paddingHorizontal: 16, borderRadius: 12, marginBottom: 4,
  },
  pickerOptTxt: { fontSize: 20, fontWeight: "600" },
  btnCancelar: { marginTop: 12, borderRadius: 12, borderWidth: 1, alignItems: "center", padding: 16 },
  btnCancelarTxt: { fontSize: 18, fontWeight: "600" },
});
