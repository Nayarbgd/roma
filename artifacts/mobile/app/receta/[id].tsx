import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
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

import { IngredienteReceta, Receta, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function MargenCalc({ porUnidad }: { porUnidad: number }) {
  const colors = useColors();
  const [margen, setMargen] = useState("");
  const margenNum = parseFloat(margen.replace(",", "."));
  const precioPersonalizado = !isNaN(margenNum) && margenNum > 0 ? porUnidad * (1 + margenNum / 100) : null;

  return (
    <View style={[mc.box, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
      <Text style={[mc.titulo, { color: colors.foreground }]}>Calculadora de precios</Text>
      {[
        { label: "Precio sugerido 1:2", val: porUnidad * 2 },
        { label: "Precio sugerido 1:3", val: porUnidad * 3 },
        { label: "Precio sugerido 1:4", val: porUnidad * 4 },
      ].map((p) => (
        <View key={p.label} style={[mc.fila, { borderBottomColor: colors.border }]}>
          <Text style={[mc.filaLabel, { color: colors.foreground }]}>{p.label}</Text>
          <Text style={[mc.filaVal, { color: colors.primary }]}>${p.val.toFixed(2)}</Text>
        </View>
      ))}
      <Text style={[mc.subLabel, { color: colors.foreground }]}>Margen personalizado (%)</Text>
      <View style={mc.margenRow}>
        <TextInput
          style={[mc.margenInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
          value={margen}
          onChangeText={setMargen}
          placeholder="Ej: 150"
          placeholderTextColor={colors.mutedForeground}
          keyboardType="decimal-pad"
        />
        {precioPersonalizado !== null && (
          <View style={[mc.margenResult, { backgroundColor: colors.primary }]}>
            <Text style={mc.margenResultTxt}>${precioPersonalizado.toFixed(2)}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export default function RecetaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const esNueva = id === "nueva";
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { recetas, ingredientes, agregarReceta, editarReceta, calcularCosto } = useApp();

  const recetaOriginal = useMemo(
    () => (esNueva ? null : recetas.find((r) => r.id === id) ?? null),
    [esNueva, id, recetas]
  );

  const [nombre, setNombre] = useState(recetaOriginal?.nombre ?? "");
  const [cantidadTexto, setCantidadTexto] = useState(
    recetaOriginal?.cantidadProducida ? String(recetaOriginal.cantidadProducida) : ""
  );
  const [ings, setIngs] = useState<IngredienteReceta[]>(recetaOriginal?.ingredientes ?? []);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [cantidadIngModal, setCantidadIngModal] = useState("");
  const [ingSeleccionado, setIngSeleccionado] = useState<string | null>(null);

  useEffect(() => {
    if (recetaOriginal) {
      setNombre(recetaOriginal.nombre);
      setCantidadTexto(String(recetaOriginal.cantidadProducida));
      setIngs(recetaOriginal.ingredientes);
    }
  }, [recetaOriginal]);

  const recetaActual: Receta = useMemo(() => ({
    id: id === "nueva" ? "__preview__" : id,
    nombre,
    ingredientes: ings,
    cantidadProducida: parseFloat(cantidadTexto) || 0,
  }), [id, nombre, ings, cantidadTexto]);

  const costo = useMemo(() => calcularCosto(recetaActual), [calcularCosto, recetaActual]);

  const ingredientesDisponibles = ingredientes.filter(
    (i) => !ings.some((ri) => ri.ingredienteId === i.id)
  );

  function agregarIngredienteReceta() {
    if (!ingSeleccionado) return;
    const cant = parseFloat(cantidadIngModal.replace(",", "."));
    if (isNaN(cant) || cant <= 0) {
      Alert.alert("Error", "Escriba una cantidad válida mayor a 0");
      return;
    }
    setIngs((prev) => [...prev, { ingredienteId: ingSeleccionado, cantidad: cant }]);
    setPickerVisible(false);
    setIngSeleccionado(null);
    setCantidadIngModal("");
  }

  function quitarIngrediente(ingId: string) {
    setIngs((prev) => prev.filter((ri) => ri.ingredienteId !== ingId));
  }

  async function guardar() {
    if (!nombre.trim()) { setError("Escriba el nombre de la receta"); return; }
    const cant = parseFloat(cantidadTexto.replace(",", "."));
    if (isNaN(cant) || cant <= 0) { setError("Escriba la cantidad producida mayor a 0"); return; }
    if (ings.length === 0) { setError("Agregue al menos un ingrediente"); return; }
    setGuardando(true);
    try {
      const datos = { nombre: nombre.trim(), ingredientes: ings, cantidadProducida: cant };
      if (esNueva) {
        await agregarReceta(datos);
      } else {
        await editarReceta(id, datos);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } finally {
      setGuardando(false);
    }
  }

  const botPad = insets.bottom + (Platform.OS === "web" ? 34 : 20);

  return (
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[s.content, { paddingBottom: botPad + 20 }]}
      keyboardShouldPersistTaps="handled"
    >
      {!!error && (
        <View style={[s.errorBox, { backgroundColor: "#FFEBEE" }]}>
          <Feather name="alert-circle" size={20} color={colors.destructive} />
          <Text style={[s.errorTxt, { color: colors.destructive }]}>{error}</Text>
        </View>
      )}

      <Text style={[s.label, { color: colors.foreground }]}>Nombre de la receta</Text>
      <TextInput
        style={[s.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
        value={nombre}
        onChangeText={(t) => { setNombre(t); setError(""); }}
        placeholder="Ej: Flan de vainilla..."
        placeholderTextColor={colors.mutedForeground}
      />

      <Text style={[s.label, { color: colors.foreground }]}>Cantidad que produce</Text>
      <TextInput
        style={[s.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
        value={cantidadTexto}
        onChangeText={(t) => { setCantidadTexto(t); setError(""); }}
        placeholder="Ej: 20"
        placeholderTextColor={colors.mutedForeground}
        keyboardType="decimal-pad"
      />

      <View style={s.ingHeader}>
        <Text style={[s.label, { color: colors.foreground, marginTop: 0 }]}>Ingredientes</Text>
        <TouchableOpacity
          style={[s.btnAgrIng, { backgroundColor: colors.primary }]}
          onPress={() => {
            if (ingredientesDisponibles.length === 0) {
              Alert.alert("Sin ingredientes", "No hay más ingredientes disponibles. Agregue ingredientes en la pestaña Ingredientes.");
              return;
            }
            setIngSeleccionado(null);
            setCantidadIngModal("");
            setPickerVisible(true);
          }}
        >
          <Feather name="plus" size={20} color="#fff" />
          <Text style={s.btnAgrIngTxt}>Agregar</Text>
        </TouchableOpacity>
      </View>

      {ings.length === 0 && (
        <View style={[s.ingVacio, { backgroundColor: colors.muted }]}>
          <Text style={[s.ingVacioTxt, { color: colors.mutedForeground }]}>
            Todavía no hay ingredientes en esta receta
          </Text>
        </View>
      )}

      {ings.map((ri) => {
        const ing = ingredientes.find((i) => i.id === ri.ingredienteId);
        if (!ing) return null;
        return (
          <View key={ri.ingredienteId} style={[s.ingRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.ingNombre, { color: colors.foreground }]}>{ing.nombre}</Text>
              <Text style={[s.ingCant, { color: colors.mutedForeground }]}>
                {ri.cantidad} {ing.unidad} · ${(ing.precio * ri.cantidad).toFixed(2)}
              </Text>
            </View>
            <TouchableOpacity onPress={() => quitarIngrediente(ri.ingredienteId)} style={s.ingDel}>
              <Feather name="x-circle" size={28} color={colors.destructive} />
            </TouchableOpacity>
          </View>
        );
      })}

      {costo.ok && (
        <>
          <View style={[s.costoBox, { backgroundColor: "#E8F5E9", borderColor: "#A5D6A7" }]}>
            <Text style={[s.costoTitulo, { color: "#1B5E20" }]}>Costo de producción</Text>
            <View style={s.costoFila}>
              <Text style={[s.costoLabel, { color: "#2E7D32" }]}>Costo total:</Text>
              <Text style={[s.costoVal, { color: "#1B5E20" }]}>${costo.total.toFixed(2)}</Text>
            </View>
            <View style={s.costoFila}>
              <Text style={[s.costoLabel, { color: "#2E7D32" }]}>Costo por unidad:</Text>
              <Text style={[s.costoVal, { color: "#1B5E20" }]}>${costo.porUnidad.toFixed(2)}</Text>
            </View>
          </View>
          <MargenCalc porUnidad={costo.porUnidad} />
        </>
      )}

      <TouchableOpacity
        style={[s.btnGuardar, { backgroundColor: guardando ? colors.mutedForeground : colors.primary }]}
        onPress={guardar}
        disabled={guardando}
      >
        <Feather name="save" size={24} color="#fff" />
        <Text style={s.btnGuardarTxt}>{guardando ? "Guardando..." : "Guardar Receta"}</Text>
      </TouchableOpacity>

      <Modal visible={pickerVisible} animationType="slide" presentationStyle="pageSheet" transparent>
        <View style={s.pickerOverlay}>
          <View style={[s.pickerBox, { backgroundColor: colors.card }]}>
            <Text style={[s.pickerTitulo, { color: colors.foreground }]}>Agregar ingrediente</Text>
            <Text style={[s.pickerSub, { color: colors.mutedForeground }]}>Seleccione un ingrediente</Text>
            <ScrollView style={{ maxHeight: 220 }}>
              {ingredientesDisponibles.map((ing) => (
                <TouchableOpacity
                  key={ing.id}
                  style={[
                    s.pickerOpt,
                    { backgroundColor: ingSeleccionado === ing.id ? colors.secondary : "transparent" },
                  ]}
                  onPress={() => setIngSeleccionado(ing.id)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[s.pickerOptNombre, { color: colors.foreground }]}>{ing.nombre}</Text>
                    <Text style={[s.pickerOptSub, { color: colors.mutedForeground }]}>
                      ${ing.precio} / {ing.unidad}
                    </Text>
                  </View>
                  {ingSeleccionado === ing.id && <Feather name="check-circle" size={24} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            {ingSeleccionado && (
              <>
                <Text style={[s.pickerSub, { color: colors.foreground, marginTop: 16 }]}>Cantidad a usar</Text>
                <TextInput
                  style={[s.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                  value={cantidadIngModal}
                  onChangeText={setCantidadIngModal}
                  placeholder="Ej: 0.5"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="decimal-pad"
                  autoFocus
                />
              </>
            )}
            <View style={s.pickerBotones}>
              <TouchableOpacity
                style={[s.btnCancelar, { borderColor: colors.border }]}
                onPress={() => setPickerVisible(false)}
              >
                <Text style={[s.btnCancelarTxt, { color: colors.mutedForeground }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.btnConfirmar, { backgroundColor: ingSeleccionado ? colors.primary : colors.muted }]}
                onPress={agregarIngredienteReceta}
                disabled={!ingSeleccionado}
              >
                <Text style={[s.btnConfirmarTxt, { color: ingSeleccionado ? "#fff" : colors.mutedForeground }]}>
                  Agregar
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const mc = StyleSheet.create({
  box: { borderRadius: 14, padding: 18, borderWidth: 1, marginTop: 12, marginBottom: 4 },
  titulo: { fontSize: 19, fontWeight: "700", marginBottom: 14 },
  fila: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 1 },
  filaLabel: { fontSize: 17 },
  filaVal: { fontSize: 17, fontWeight: "700" },
  subLabel: { fontSize: 17, fontWeight: "600", marginTop: 16, marginBottom: 8 },
  margenRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  margenInput: {
    flex: 1, height: 54, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, fontSize: 18,
  },
  margenResult: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14 },
  margenResultTxt: { color: "#fff", fontSize: 18, fontWeight: "700" },
});

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 18, gap: 4 },
  label: { fontSize: 18, fontWeight: "600", marginTop: 16, marginBottom: 6 },
  input: { height: 58, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, fontSize: 18 },
  ingHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20, marginBottom: 8 },
  btnAgrIng: { flexDirection: "row", alignItems: "center", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, gap: 6 },
  btnAgrIngTxt: { color: "#fff", fontSize: 17, fontWeight: "700" },
  ingVacio: { borderRadius: 12, padding: 18, alignItems: "center" },
  ingVacioTxt: { fontSize: 16, textAlign: "center" },
  ingRow: {
    flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 8,
  },
  ingNombre: { fontSize: 18, fontWeight: "600" },
  ingCant: { fontSize: 15, marginTop: 2 },
  ingDel: { padding: 4 },
  costoBox: { borderRadius: 14, padding: 18, borderWidth: 1, marginTop: 16 },
  costoTitulo: { fontSize: 18, fontWeight: "700", marginBottom: 12 },
  costoFila: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  costoLabel: { fontSize: 17 },
  costoVal: { fontSize: 17, fontWeight: "700" },
  btnGuardar: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    borderRadius: 16, height: 64, gap: 12, marginTop: 24,
  },
  btnGuardarTxt: { color: "#fff", fontSize: 20, fontWeight: "700" },
  errorBox: { borderRadius: 10, padding: 14, flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4 },
  errorTxt: { fontSize: 16, flex: 1 },
  pickerOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  pickerBox: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  pickerTitulo: { fontSize: 20, fontWeight: "700", marginBottom: 4 },
  pickerSub: { fontSize: 16, marginBottom: 8 },
  pickerOpt: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 10, marginBottom: 4 },
  pickerOptNombre: { fontSize: 18, fontWeight: "600" },
  pickerOptSub: { fontSize: 14, marginTop: 2 },
  pickerBotones: { flexDirection: "row", gap: 12, marginTop: 16 },
  btnCancelar: { flex: 1, borderRadius: 12, borderWidth: 1, alignItems: "center", padding: 16 },
  btnCancelarTxt: { fontSize: 17, fontWeight: "600" },
  btnConfirmar: { flex: 1, borderRadius: 12, alignItems: "center", padding: 16 },
  btnConfirmarTxt: { fontSize: 17, fontWeight: "700" },
});
