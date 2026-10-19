import { LogoTexture } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/**
 * Globo del hero: el MISMO planeta del logo (textura con retícula), girando despacio sobre sí
 * mismo. Solo CSS (transform), sin JavaScript ni 3D. Con "reducir movimiento" queda quieto.
 */
export function HeroGlobe({ className }: { className?: string }) {
  return (
    <div className={cn("relative aspect-square", className)} aria-hidden="true">
      <div className="absolute inset-0 motion-ok:animate-[gira_90s_linear_infinite]">
        <LogoTexture
          name="globo-linea-blanco"
          alt=""
          preload
          sizes="(min-width: 768px) 52vw, 90vw"
          className="w-full opacity-75"
        />
      </div>
    </div>
  );
}
