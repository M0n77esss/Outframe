"use client";

import { ErrorScreen } from "@/components/layout/error-screen";

/** Errores de cualquier página (tienda, cuenta, admin). Ver ErrorScreen: recarga una vez y si no, avisa. */
export default function Error(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorScreen {...props} />;
}
