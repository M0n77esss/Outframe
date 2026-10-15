import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Logo } from "./logo";

describe("<Logo>", () => {
  it("es una imagen accesible con nombre y usa el SVG de la forma como máscara", () => {
    render(<Logo variant="globo" tone="azul" title="Globo Outspace" />);
    const logo = screen.getByRole("img", { name: "Globo Outspace" });
    expect(logo.style.maskImage).toContain("/brand/globo-negro.svg");
    expect(logo.style.background).toContain("var(--color-azul-cielo)");
  });

  it("con title vacío es decorativo y queda oculto para lectores de pantalla", () => {
    const { container } = render(<Logo title="" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.getAttribute("role")).toBeNull();
    expect(el.getAttribute("aria-hidden")).toBe("true");
  });

  it("respeta la proporción real del dibujo", () => {
    const { container } = render(<Logo variant="figura-nombre" />);
    expect((container.firstElementChild as HTMLElement).style.aspectRatio).toMatch(
      /174\.28 \/ 99\.88/,
    );
  });
});
