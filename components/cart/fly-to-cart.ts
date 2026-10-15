"use client";

import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

/**
 * "Volar al carrito": una copia de la miniatura del producto viaja en arco hasta el icono del
 * carrito y se encoge. Solo transform y opacity (Web Animations API). Con movimiento reducido no
 * hace nada: el contador se actualiza sin animación.
 */
export function flyToCart(source: Element | null): Promise<void> {
  const target = document.querySelector("[data-cart-target]");
  if (!source || !target || prefersReducedMotion()) return Promise.resolve();

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const img = source.querySelector("img") ?? (source as HTMLImageElement);
  const src = img instanceof HTMLImageElement ? img.currentSrc || img.src : null;
  if (!src || from.width === 0) return Promise.resolve();

  const size = Math.min(from.width, from.height, 220);
  const ghost = document.createElement("img");
  ghost.src = src;
  ghost.alt = "";
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: "cover",
    zIndex: "200",
    pointerEvents: "none",
    clipPath: "polygon(29% 0, 71% 0, 100% 29%, 100% 71%, 71% 100%, 29% 100%, 0 71%, 0 29%)",
    willChange: "transform, opacity",
  });
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const end = 28 / size;

  const animation = ghost.animate(
    [
      { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
      // Arco: sube un poco antes de caer en el icono.
      {
        transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 120}px) scale(0.55) rotate(-12deg)`,
        opacity: 1,
        offset: 0.45,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(${end}) rotate(-24deg)`, opacity: 0.2 },
    ],
    { duration: 720, easing: "cubic-bezier(0.76, 0, 0.24, 1)", fill: "forwards" },
  );
  return animation.finished.then(
    () => ghost.remove(),
    () => ghost.remove(),
  );
}
