import { IconShield } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/**
 * Sello "Revisado uno por uno": texto en círculo que gira lento alrededor del escudo.
 * Con movimiento reducido queda quieto.
 */
export function QualitySeal({ className }: { className?: string }) {
  return (
    <div
      className={cn("relative grid size-28 shrink-0 place-items-center", className)}
      role="img"
      aria-label="Revisado uno por uno"
    >
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 motion-ok:animate-[spin_18s_linear_infinite]"
        aria-hidden="true"
      >
        <defs>
          <path id="sello-circulo" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
        </defs>
        <text
          className="fill-current font-mono text-[9.5px] font-bold uppercase"
          letterSpacing="2.6"
        >
          <textPath href="#sello-circulo">Revisado uno por uno · Outspace ·</textPath>
        </text>
      </svg>
      <span className="grid size-12 place-items-center bg-azul-cielo text-negro octagono">
        <IconShield size={24} />
      </span>
    </div>
  );
}
