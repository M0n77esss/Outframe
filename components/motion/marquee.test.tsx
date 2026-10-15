import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Marquee } from "./marquee";

describe("<Marquee>", () => {
  it("expone una sola lista accesible; la copia para el bucle está oculta", () => {
    render(<Marquee label="Marcas" items={["Nike", "Jordan"]} />);
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(screen.getByRole("list", { name: "Marcas" })).toBeInTheDocument();
    expect(screen.getAllByText("Nike")).toHaveLength(2);
  });
});
