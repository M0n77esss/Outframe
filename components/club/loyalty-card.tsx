"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { markTierSeenAction } from "@/app/(tienda)/cuenta/club/actions";
import { Logo, LogoTexture } from "@/components/brand/logo";
import { Counter } from "@/components/motion/counter";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { cn } from "@/lib/utils";

export type LoyaltyCardProps = {
  name: string;
  memberNumber: string;
  tierKey: "despegue" | "orbita" | "galaxia";
  tierName: string;
  perks: string[];
  available: number;
  pending: number;
  valueCop: string;
  qrSvg: string;
  levelUp: boolean;
};

const MAX_TILT = 12; // grados

/**
 * Tarjeta del Outspace Club. Inclinación 3D con el ratón (o el giroscopio del móvil), brillo
 * holográfico que sigue la inclinación, giro para ver el reverso y animación al subir de nivel.
 * Todo con transform/opacity; con movimiento reducido la tarjeta queda quieta.
 */
export function LoyaltyCard(props: LoyaltyCardProps) {
  const tiltRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [flipped, setFlipped] = useState(false);
  const [gyro, setGyro] = useState<"no" | "pedir" | "activo">("no");
  const [celebrate, setCelebrate] = useState(props.levelUp);
  const [, start] = useTransition();

  // Aplica la inclinación en el siguiente cuadro (como mucho una vez por frame).
  const tilt = (rx: number, ry: number) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = tiltRef.current;
      if (!el) return;
      el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      // El brillo se desplaza en sentido contrario a la inclinación.
      el.style.setProperty("--sx", `${(-ry / MAX_TILT) * 30}%`);
      el.style.setProperty("--sy", `${(rx / MAX_TILT) * 30}%`);
      el.style.setProperty(
        "--brillo",
        String(0.35 + (Math.abs(rx) + Math.abs(ry)) / (MAX_TILT * 3)),
      );
    });
  };

  // Giroscopio: en iOS hay que pedir permiso con un toque; en Android funciona directo.
  useEffect(() => {
    if (
      prefersReducedMotion() ||
      typeof window === "undefined" ||
      !("DeviceOrientationEvent" in window)
    )
      return;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (!touch) return;
    const needsPermission =
      typeof (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
        .requestPermission === "function";
    const id = requestAnimationFrame(() => setGyro(needsPermission ? "pedir" : "activo"));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (gyro !== "activo") return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      const beta = e.beta ?? 45; // inclinación adelante/atrás
      const gamma = e.gamma ?? 0; // izquierda/derecha
      const clamp = (v: number) => Math.max(-MAX_TILT, Math.min(MAX_TILT, v));
      tilt(clamp(-(beta - 45) / 3), clamp(gamma / 3));
    };
    window.addEventListener("deviceorientation", onOrientation);
    return () => window.removeEventListener("deviceorientation", onOrientation);
  }, [gyro]);

  // Subida de nivel: celebración una vez y se marca como vista.
  useEffect(() => {
    if (!props.levelUp) return;
    const t = setTimeout(() => {
      setCelebrate(false);
      start(() => markTierSeenAction());
    }, 2600);
    return () => clearTimeout(t);
  }, [props.levelUp]);

  return (
    <div className="grid justify-items-center gap-5 overflow-x-clip px-2 py-2">
      <div
        className="relative w-full max-w-[26rem] [perspective:1100px]"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
          const r = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          tilt(-y * MAX_TILT * 2, x * MAX_TILT * 2);
        }}
        onPointerLeave={() => tilt(0, 0)}
      >
        {celebrate && <LevelUpBurst tierName={props.tierName} />}
        <div
          ref={tiltRef}
          data-testid="tarjeta-club"
          className={cn(
            "relative aspect-[1.586/1] w-full [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] [transform-style:preserve-3d]",
            "motion-ok:transition-transform motion-ok:duration-200 motion-ok:ease-out",
            celebrate && "motion-ok:animate-[club-sube_1400ms_var(--ease-salto)_both]",
          )}
        >
          <div
            className={cn(
              "absolute inset-0 [transform-style:preserve-3d] motion-ok:transition-transform motion-ok:duration-700 motion-ok:ease-[var(--ease-in-out-quart)]",
              flipped && "[transform:rotateY(180deg)]",
            )}
          >
            <Front {...props} hidden={flipped} />
            <Back {...props} hidden={!flipped} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-pressed={flipped}
          className="h-10 rounded-pildora border border-linea px-4 font-etiqueta hover:bg-texto hover:text-fondo"
        >
          {flipped ? "Ver anverso" : "Ver beneficios (reverso)"}
        </button>
        {gyro === "pedir" && (
          <button
            type="button"
            onClick={async () => {
              const api = DeviceOrientationEvent as unknown as {
                requestPermission: () => Promise<string>;
              };
              setGyro((await api.requestPermission()) === "granted" ? "activo" : "no");
            }}
            className="h-10 rounded-pildora border border-linea px-4 font-etiqueta hover:bg-texto hover:text-fondo"
          >
            Mover con el teléfono
          </button>
        )}
      </div>
    </div>
  );
}

function Front({
  name,
  memberNumber,
  tierName,
  available,
  qrSvg,
  hidden,
}: LoyaltyCardProps & { hidden: boolean }) {
  return (
    <div
      aria-hidden={hidden}
      className="grano absolute inset-0 isolate overflow-hidden rounded-[1.4rem] bg-degradado text-negro shadow-dura [backface-visibility:hidden]"
    >
      <div
        className="pointer-events-none absolute -top-[18%] -right-[22%] -z-10 w-[78%] opacity-45"
        aria-hidden="true"
      >
        <LogoTexture name="globo-linea-blanco" alt="" sizes="20rem" />
      </div>
      <Sheen />
      <div className="relative flex h-full flex-col justify-between p-[6%]">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-etiqueta text-[0.62rem] sm:text-xs">[ Outspace Club ]</p>
            <p
              className="mt-1 font-titular text-[clamp(1.4rem,7vw,2.1rem)] leading-none"
              data-testid="nivel-tarjeta"
            >
              {tierName}
            </p>
          </div>
          <Logo variant="figura" tone="negro" title="" className="w-[26%]" />
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p
              className="font-titular text-[clamp(1.8rem,9vw,2.7rem)] leading-none"
              data-testid="puntos-tarjeta"
            >
              <Counter value={available} />
            </p>
            <p className="font-etiqueta text-[0.6rem] sm:text-[0.7rem]">Puntos disponibles</p>
            <p className="mt-[5%] truncate font-titular text-[clamp(0.8rem,3.6vw,1.05rem)] uppercase">
              {name}
            </p>
            <p
              className="font-mono text-[clamp(0.7rem,3.2vw,0.9rem)] tracking-[0.18em]"
              data-testid="numero-socio"
            >
              {memberNumber}
            </p>
          </div>
          <div
            className="aspect-square w-[24%] shrink-0 rounded-md bg-blanco p-[2.2%] [&_svg]:h-full [&_svg]:w-full"
            role="img"
            aria-label={`Código QR del socio ${memberNumber}`}
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
        </div>
      </div>
    </div>
  );
}

function Back({
  tierName,
  perks,
  pending,
  valueCop,
  memberNumber,
  hidden,
}: LoyaltyCardProps & { hidden: boolean }) {
  return (
    <div
      aria-hidden={hidden}
      className="absolute inset-0 [transform:rotateY(180deg)] overflow-hidden rounded-[1.4rem] bg-negro text-blanco shadow-dura-azul [backface-visibility:hidden]"
      data-testid="reverso-tarjeta"
    >
      <div
        className="pointer-events-none absolute -bottom-[30%] -left-[15%] w-[70%] opacity-20"
        aria-hidden="true"
      >
        <LogoTexture name="globo-linea-blanco" alt="" sizes="18rem" />
      </div>
      <Sheen />
      <div className="relative flex h-full flex-col justify-between p-[6%]">
        <div>
          <p className="font-etiqueta text-[0.62rem] text-celeste sm:text-xs">
            [ Beneficios {tierName} ]
          </p>
          <ul className="mt-[4%] grid gap-[3%] text-[clamp(0.68rem,3.1vw,0.86rem)] leading-snug">
            {perks.map((p) => (
              <li key={p} className="flex gap-2">
                <span className="text-azul-cielo" aria-hidden="true">
                  ✦
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-end justify-between gap-2 font-mono text-[clamp(0.6rem,2.8vw,0.78rem)]">
          <span>
            Pendientes: {pending.toLocaleString("es-CO")}
            <br />
            Tus puntos valen {valueCop}
          </span>
          <span className="tracking-[0.18em]">{memberNumber}</span>
        </div>
      </div>
    </div>
  );
}

/** Brillo holográfico: una capa con degradado que se desplaza (transform) con la inclinación. */
function Sheen() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      <div
        className="absolute -inset-1/2 [transform:translate3d(var(--sx,0%),var(--sy,0%),0)_rotate(18deg)] opacity-[var(--brillo,0.35)] mix-blend-overlay"
        style={{
          background:
            "linear-gradient(105deg, transparent 30%, rgb(255 255 255 / 0.85) 42%, rgb(126 193 231 / 0.9) 47%, rgb(194 220 242 / 0.8) 52%, transparent 64%)",
        }}
      />
    </div>
  );
}

/** Celebración al subir de nivel: anillos que se expanden y el nombre del nivel. */
function LevelUpBurst({ tierName }: { tierName: string }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
      role="status"
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute aspect-square w-[70%] rounded-full border-2 border-azul-cielo opacity-0 motion-ok:animate-[anillo_1600ms_var(--ease-out-expo)_both]"
          style={{ animationDelay: `${i * 220}ms` }}
        />
      ))}
      <p className="relative -translate-y-[130%] bg-negro px-4 py-2 font-titular text-sm text-blanco motion-ok:animate-[linea-sube_500ms_var(--ease-out-expo)_both]">
        ¡Subiste a {tierName}!
      </p>
    </div>
  );
}
