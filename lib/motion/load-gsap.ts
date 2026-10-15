/**
 * Carga diferida de GSAP + ScrollTrigger + SplitText. Nunca entra en el bundle inicial:
 * se pide la primera vez que un componente lo necesita y se comparte después.
 */
type GsapBundle = {
  gsap: typeof import("gsap").gsap;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
  SplitText: typeof import("gsap/SplitText").SplitText;
};

let promise: Promise<GsapBundle> | null = null;

export function loadGsap(): Promise<GsapBundle> {
  promise ??= Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
    import("gsap/SplitText"),
  ]).then(([{ gsap }, { ScrollTrigger }, { SplitText }]) => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    return { gsap, ScrollTrigger, SplitText };
  });
  return promise;
}
