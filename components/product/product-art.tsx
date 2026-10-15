import { cn } from "@/lib/utils";

export type ProductArtKind = "sneaker" | "hoodie" | "perfume";

/**
 * Ilustraciones de producto de EJEMPLO para el sistema de diseño (no son fotos reales).
 * Se reemplazan por fotos de producto en la Fase 1.
 */
export function ProductArt({ kind, className }: { kind: ProductArtKind; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={kind === "sneaker" ? "0 0 200 130" : "0 0 200 200"}
      className={cn("text-negro", className)}
    >
      {kind === "sneaker" && (
        <g>
          <path
            fill="currentColor"
            d="M14 92c0-14 8-22 22-26l34-10c10-16 22-26 36-26h12c6 14 18 22 32 28l28 12c12 5 16 14 14 22z"
          />
          <path fill="currentColor" d="M10 92h180q6 0 6 6v6q0 6-6 6H18q-8 0-8-8z" />
          <path fill="var(--color-blanco)" d="M12 98h182v4H12z" />
          <path
            fill="none"
            stroke="var(--color-blanco)"
            strokeWidth="4"
            strokeLinecap="round"
            d="M52 84c40 4 84-6 126-22"
          />
          <path
            fill="none"
            stroke="var(--color-blanco)"
            strokeWidth="2.5"
            strokeLinecap="round"
            d="M86 52l10 6M92 44l10 6M98 37l10 6"
          />
        </g>
      )}
      {kind === "hoodie" && (
        <g>
          <path
            fill="currentColor"
            d="M62 40c10-12 24-18 38-18s28 6 38 18l34 20 20 70-24 8-12-38v82H44v-82l-12 38-24-8 20-70z"
          />
          <path
            fill="var(--color-tinta-700)"
            d="M78 36c6-8 14-12 22-12s16 4 22 12c-6 10-14 16-22 16s-16-6-22-16z"
          />
          <path
            fill="none"
            stroke="var(--color-blanco)"
            strokeWidth="2.5"
            strokeLinecap="round"
            d="M92 52v26M108 52v26M70 128h60l-8 30H78z"
          />
        </g>
      )}
      {kind === "perfume" && (
        <g>
          <path fill="currentColor" d="M82 26h36v30H82z" />
          <path fill="var(--color-tinta-700)" d="M90 56h20v10H90z" />
          <path
            fill="currentColor"
            d="M52 66h96q14 0 14 14v90q0 14-14 14H52q-14 0-14-14V80q0-14 14-14z"
          />
          <path fill="var(--color-blanco)" d="M66 110h68v40H66z" />
          <path stroke="var(--color-negro)" strokeWidth="3" d="M76 124h48M84 136h32" />
          <path
            fill="none"
            stroke="var(--color-blanco)"
            strokeOpacity=".5"
            strokeWidth="3"
            strokeLinecap="round"
            d="M52 84v74"
          />
        </g>
      )}
    </svg>
  );
}
