/** Navegación de la tienda (sin dependencias: se puede importar desde componentes cliente). */
export const NAV_PRIMARY = [
  { href: "/hombre", label: "Hombre" },
  { href: "/mujer", label: "Mujer" },
  { href: "/sneakers", label: "Sneakers" },
  { href: "/perfumes/arabes", label: "Perfumes árabes" },
  { href: "/perfumes/disenador", label: "Perfumes de diseñador" },
  { href: "/tienda", label: "Toda la tienda" },
] as const;

export const NAV_HELP = [
  { href: "/club", label: "Outspace Club" },
  { href: "/autenticidad", label: "Autenticidad" },
  { href: "/envios", label: "Envíos" },
  { href: "/cambios-y-devoluciones", label: "Cambios y devoluciones" },
  { href: "/preguntas-frecuentes", label: "Preguntas frecuentes" },
  { href: "/contacto", label: "Contacto" },
] as const;
