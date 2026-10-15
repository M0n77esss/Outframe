/**
 * Ejecuta `callback` una sola vez cuando `el` se acerca al viewport. Sirve para no cargar ni
 * inicializar GSAP en elementos que el usuario todavía no ve (menos trabajo al cargar = mejor TBT).
 * Devuelve la función de limpieza.
 */
export function whenNear(el: Element, callback: () => void, rootMargin = "25% 0px"): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        callback();
      }
    },
    { rootMargin },
  );
  observer.observe(el);
  return () => observer.disconnect();
}

const SCROLL_INTENT = ["scroll", "wheel", "touchmove", "keydown"] as const;

/**
 * Ejecuta `callback` con el primer gesto de desplazamiento (o tecla). Lo que solo tiene sentido
 * al hacer scroll (parallax, scroll suave) no compite con la carga inicial de la página.
 */
export function onFirstScroll(
  callback: () => void,
  events: readonly string[] = SCROLL_INTENT,
): () => void {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    cleanup();
    callback();
  };
  const cleanup = () => events.forEach((e) => window.removeEventListener(e, run));
  events.forEach((e) => window.addEventListener(e, run, { passive: true, once: true }));
  if (window.scrollY > 0) run();
  return cleanup;
}
