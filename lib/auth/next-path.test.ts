import { describe, expect, it } from "vitest";
import { safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it("acepta rutas internas", () => {
    expect(safeNextPath("/carrito")).toBe("/carrito");
    expect(safeNextPath("/producto/x?talla=M")).toBe("/producto/x?talla=M");
  });
  it("rechaza sitios externos y valores vacíos", () => {
    for (const bad of [
      "https://malo.com",
      "//malo.com",
      "/\\malo.com",
      "",
      null,
      undefined,
      "javascript:alert(1)",
    ]) {
      expect(safeNextPath(bad)).toBe("/cuenta");
    }
  });
});
