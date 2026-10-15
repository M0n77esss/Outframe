import { ViewTransition, type ReactNode } from "react";

/**
 * Transición entre páginas con la View Transitions API (vía <ViewTransition> de React).
 * Envuelve el contenido de cada page.tsx (no el layout: los layouts persisten y no animan).
 * La dirección la marca el enlace: <Link transitionTypes={["nav-adelante"]}> o ["nav-atras"].
 * Sin tipo (atrás del navegador, refresh) no hay deslizamiento. Estilos en app/globals.css.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const types = { "nav-adelante": "nav-adelante", "nav-atras": "nav-atras", default: "none" };
  return (
    <ViewTransition enter={types} exit={types} default="none">
      {children}
    </ViewTransition>
  );
}
