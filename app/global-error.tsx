"use client";

import { ErrorScreen } from "@/components/layout/error-screen";
import { fontVariables } from "./fonts";
import "./globals.css";

/**
 * Error en el layout raíz (o una navegación que se corta antes de llegar a una página). Reemplaza
 * todo el documento: por eso trae sus propias etiquetas, fuentes y estilos.
 */
export default function GlobalError(props: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="es-CO" className={`${fontVariables} antialiased`}>
      <body>
        <title>Algo falló · OUTSPACE</title>
        <ErrorScreen {...props} />
      </body>
    </html>
  );
}
