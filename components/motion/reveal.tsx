"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

type RevealProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  /** Retraso en ms (para escalonar varios elementos). */
  delay?: number;
  /** Desplazamiento inicial en px. */
  y?: number;
  /** Repetir cada vez que entra en pantalla. Por defecto solo la primera. */
  repeat?: boolean;
  className?: string;
};

/**
 * Fundido + subida al entrar en pantalla. Sin librerías: IntersectionObserver + transición CSS
 * (solo opacity y transform). Los estados están en app/globals.css bajo [data-reveal].
 */
export function Reveal<T extends ElementType = "div">({
  as,
  children,
  delay = 0,
  y = 28,
  repeat = false,
  className,
}: RevealProps<T>) {
  const Tag: ElementType = as ?? "div";
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          el.dataset.visible = "true";
          if (!repeat) observer.disconnect();
        } else if (repeat) {
          el.dataset.visible = "false";
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [repeat]);

  return (
    <Tag
      ref={ref}
      data-reveal=""
      className={className}
      style={{ "--reveal-delay": `${delay}ms`, "--reveal-y": `${y}px` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
