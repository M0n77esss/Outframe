import { describe, expect, it } from "vitest";
import { addressSchema } from "./address-schema";
import { mobileSchema, onboardingSchema, profileSchema } from "./schemas";
import { findMunicipality, placeLabel, DEPARTMENTS } from "@/lib/geo/colombia";

describe("celular colombiano", () => {
  it("acepta 10 dígitos que empiezan por 3, con espacios o +57", () => {
    expect(mobileSchema.parse("300 123 4567")).toBe("3001234567");
    expect(mobileSchema.parse("+57 300-123-4567")).toBe("3001234567");
    expect(mobileSchema.parse("573001234567")).toBe("3001234567");
  });
  it("rechaza fijos, números cortos y letras", () => {
    for (const bad of ["6011234567", "30012345", "300abc4567", ""]) {
      expect(mobileSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("registro (Ley 1581)", () => {
  const base = { fullName: "Laura Gómez", phone: "", birthday: "", acceptMarketing: false };
  it("sin aceptar el tratamiento de datos no deja crear la cuenta", () => {
    const res = onboardingSchema.safeParse({ ...base, acceptData: false });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.path).toEqual(["acceptData"]);
  });
  it("la publicidad es opcional y va aparte", () => {
    const res = onboardingSchema.parse({ ...base, acceptData: true });
    expect(res.acceptMarketing).toBe(false);
    expect(res.phone).toBeNull();
    expect(res.birthday).toBeNull();
  });
});

describe("perfil", () => {
  it("normaliza la cédula y deja vacíos los opcionales", () => {
    const res = profileSchema.parse({
      fullName: "Laura Gómez",
      documentId: "1.020.304.050",
      phone: "",
      birthday: "",
      usualSizeClothing: "",
      usualSizeShoes: "40",
    });
    expect(res.documentId).toBe("1020304050");
    expect(res.phone).toBeNull();
    expect(res.usualSizeClothing).toBeNull();
    expect(res.usualSizeShoes).toBe("40");
  });
  it("rechaza cumpleaños imposibles", () => {
    const tooYoung = new Date().toISOString().slice(0, 10);
    expect(profileSchema.safeParse({ fullName: "Laura Gómez", birthday: tooYoung }).success).toBe(
      false,
    );
    expect(
      profileSchema.safeParse({ fullName: "Laura Gómez", birthday: "1900-01-01" }).success,
    ).toBe(false);
    expect(
      profileSchema.safeParse({ fullName: "Laura Gómez", birthday: "2000-02-30" }).success,
    ).toBe(false);
  });
});

describe("direcciones con la lista DANE", () => {
  const address = {
    label: "Casa",
    recipient: "Laura Gómez",
    phone: "3001234567",
    departmentCode: "05",
    municipalityCode: "05001",
    neighborhood: "El Poblado",
    addressLine: "Carrera 43A # 1-50",
  };
  it("tiene los 33 departamentos y 1.122 municipios", () => {
    expect(DEPARTMENTS).toHaveLength(33);
    expect(DEPARTMENTS.reduce((n, d) => n + d.municipalities.length, 0)).toBe(1122);
    expect(findMunicipality("05", "05001")?.name).toBe("Medellín");
    expect(placeLabel("11", "11001")).toBe("Bogotá, D. C.");
  });
  it("acepta un municipio del departamento elegido", () => {
    expect(addressSchema.safeParse(address).success).toBe(true);
  });
  it("rechaza un municipio de otro departamento", () => {
    const res = addressSchema.safeParse({ ...address, municipalityCode: "11001" });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.path).toEqual(["municipalityCode"]);
  });
});
