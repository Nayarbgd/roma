import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type Unidad = "libra" | "pomo" | "jarro" | "unidad" | "kilogramo" | "otra";
export const UNIDADES: Unidad[] = ["libra", "pomo", "jarro", "unidad", "kilogramo", "otra"];
export type Periodo = "dia" | "semana" | "mes" | "año";
export const PERIODOS: { label: string; value: Periodo }[] = [
  { label: "Hoy", value: "dia" },
  { label: "Semana", value: "semana" },
  { label: "Mes", value: "mes" },
  { label: "Año", value: "año" },
];

export interface Ingrediente {
  id: string;
  nombre: string;
  precio: number;
  unidad: Unidad;
}

export interface IngredienteReceta {
  ingredienteId: string;
  cantidad: number;
}

export interface Receta {
  id: string;
  nombre: string;
  ingredientes: IngredienteReceta[];
  cantidadProducida: number;
}

export interface Compra {
  id: string;
  fecha: string;
  ingredienteId: string;
  cantidad: number;
  importe: number;
}

export interface Venta {
  id: string;
  fecha: string;
  recetaId: string;
  cantidad: number;
  precioVenta: number;
  total: number;
}

export type CostoResult =
  | { ok: true; total: number; porUnidad: number }
  | { ok: false; error: string };

interface AppContextType {
  ingredientes: Ingrediente[];
  recetas: Receta[];
  compras: Compra[];
  ventas: Venta[];
  cargando: boolean;
  agregarIngrediente: (d: Omit<Ingrediente, "id">) => Promise<void>;
  editarIngrediente: (id: string, d: Omit<Ingrediente, "id">) => Promise<void>;
  eliminarIngrediente: (id: string) => Promise<void>;
  agregarReceta: (d: Omit<Receta, "id">) => Promise<void>;
  editarReceta: (id: string, d: Omit<Receta, "id">) => Promise<void>;
  eliminarReceta: (id: string) => Promise<void>;
  agregarCompra: (d: Omit<Compra, "id">) => Promise<void>;
  eliminarCompra: (id: string) => Promise<void>;
  agregarVenta: (d: Omit<Venta, "id">) => Promise<void>;
  eliminarVenta: (id: string) => Promise<void>;
  calcularCosto: (receta: Receta) => CostoResult;
  filtrarPorPeriodo: <T extends { fecha: string }>(items: T[], p: Periodo) => T[];
}

const AppContext = createContext<AppContextType | null>(null);

const KEYS = {
  ingredientes: "@dulceria:ingredientes",
  recetas: "@dulceria:recetas",
  compras: "@dulceria:compras",
  ventas: "@dulceria:ventas",
};

function newId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

function esMismoDia(a: Date, b: Date) {
  return a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
}

function filtrarPorPeriodo<T extends { fecha: string }>(items: T[], p: Periodo): T[] {
  const hoy = new Date();
  return items.filter((item) => {
    const f = new Date(item.fecha);
    if (p === "dia") return esMismoDia(f, hoy);
    if (p === "semana") {
      const diff = Math.floor((hoy.getTime() - f.getTime()) / 86400000);
      return diff >= 0 && diff < 7;
    }
    if (p === "mes") return f.getMonth() === hoy.getMonth() && f.getFullYear() === hoy.getFullYear();
    return f.getFullYear() === hoy.getFullYear();
  });
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);
  const [recetas, setRecetas] = useState<Receta[]>([]);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [a, b, c, d] = await Promise.all([
          AsyncStorage.getItem(KEYS.ingredientes),
          AsyncStorage.getItem(KEYS.recetas),
          AsyncStorage.getItem(KEYS.compras),
          AsyncStorage.getItem(KEYS.ventas),
        ]);
        if (a) setIngredientes(JSON.parse(a));
        if (b) setRecetas(JSON.parse(b));
        if (c) setCompras(JSON.parse(c));
        if (d) setVentas(JSON.parse(d));
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const save = useCallback(async (key: string, data: unknown) => {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  }, []);

  const agregarIngrediente = useCallback(async (d: Omit<Ingrediente, "id">) => {
    const n: Ingrediente = { ...d, id: newId() };
    const u = [...ingredientes, n];
    setIngredientes(u);
    await save(KEYS.ingredientes, u);
  }, [ingredientes, save]);

  const editarIngrediente = useCallback(async (id: string, d: Omit<Ingrediente, "id">) => {
    const u = ingredientes.map((i) => (i.id === id ? { ...i, ...d } : i));
    setIngredientes(u);
    await save(KEYS.ingredientes, u);
  }, [ingredientes, save]);

  const eliminarIngrediente = useCallback(async (id: string) => {
    const u = ingredientes.filter((i) => i.id !== id);
    setIngredientes(u);
    await save(KEYS.ingredientes, u);
  }, [ingredientes, save]);

  const agregarReceta = useCallback(async (d: Omit<Receta, "id">) => {
    const n: Receta = { ...d, id: newId() };
    const u = [...recetas, n];
    setRecetas(u);
    await save(KEYS.recetas, u);
  }, [recetas, save]);

  const editarReceta = useCallback(async (id: string, d: Omit<Receta, "id">) => {
    const u = recetas.map((r) => (r.id === id ? { ...r, ...d } : r));
    setRecetas(u);
    await save(KEYS.recetas, u);
  }, [recetas, save]);

  const eliminarReceta = useCallback(async (id: string) => {
    const u = recetas.filter((r) => r.id !== id);
    setRecetas(u);
    await save(KEYS.recetas, u);
  }, [recetas, save]);

  const agregarCompra = useCallback(async (d: Omit<Compra, "id">) => {
    const n: Compra = { ...d, id: newId() };
    const u = [n, ...compras];
    setCompras(u);
    await save(KEYS.compras, u);
  }, [compras, save]);

  const eliminarCompra = useCallback(async (id: string) => {
    const u = compras.filter((c) => c.id !== id);
    setCompras(u);
    await save(KEYS.compras, u);
  }, [compras, save]);

  const agregarVenta = useCallback(async (d: Omit<Venta, "id">) => {
    const n: Venta = { ...d, id: newId() };
    const u = [n, ...ventas];
    setVentas(u);
    await save(KEYS.ventas, u);
  }, [ventas, save]);

  const eliminarVenta = useCallback(async (id: string) => {
    const u = ventas.filter((v) => v.id !== id);
    setVentas(u);
    await save(KEYS.ventas, u);
  }, [ventas, save]);

  const calcularCosto = useCallback((receta: Receta): CostoResult => {
    if (receta.ingredientes.length === 0) return { ok: false, error: "La receta no tiene ingredientes" };
    if (receta.cantidadProducida <= 0) return { ok: false, error: "La cantidad producida debe ser mayor a 0" };
    for (const ri of receta.ingredientes) {
      const ing = ingredientes.find((i) => i.id === ri.ingredienteId);
      if (!ing) return { ok: false, error: "Falta un ingrediente en la lista" };
      if (!ing.precio || ing.precio <= 0) return { ok: false, error: `"${ing.nombre}" no tiene precio` };
    }
    const total = receta.ingredientes.reduce((sum, ri) => {
      const ing = ingredientes.find((i) => i.id === ri.ingredienteId)!;
      return sum + ing.precio * ri.cantidad;
    }, 0);
    return { ok: true, total, porUnidad: total / receta.cantidadProducida };
  }, [ingredientes]);

  return (
    <AppContext.Provider
      value={{
        ingredientes, recetas, compras, ventas, cargando,
        agregarIngrediente, editarIngrediente, eliminarIngrediente,
        agregarReceta, editarReceta, eliminarReceta,
        agregarCompra, eliminarCompra,
        agregarVenta, eliminarVenta,
        calcularCosto, filtrarPorPeriodo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be inside AppProvider");
  return ctx;
}
