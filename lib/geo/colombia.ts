import data from "./colombia.json";

/**
 * Departamentos y municipios de Colombia (DIVIPOLA del DANE, datos.gov.co, conjunto gdxc-w37w).
 * Códigos oficiales: departamento de 2 dígitos, municipio de 5. 33 departamentos, 1.122 municipios.
 */
export type Department = {
  code: string;
  name: string;
  municipalities: [code: string, name: string][];
};

export const DEPARTMENTS = data as Department[];

export function findDepartment(code: string): Department | undefined {
  return DEPARTMENTS.find((d) => d.code === code);
}

export function findMunicipality(departmentCode: string, municipalityCode: string) {
  const m = findDepartment(departmentCode)?.municipalities.find(([c]) => c === municipalityCode);
  return m ? { code: m[0], name: m[1] } : undefined;
}

/** "Medellín, Antioquia" (Bogotá sale una sola vez). */
export function placeLabel(departmentCode: string, municipalityCode: string): string {
  const d = findDepartment(departmentCode);
  const m = findMunicipality(departmentCode, municipalityCode);
  if (!d || !m) return "";
  return d.code === "11" ? m.name : `${m.name}, ${d.name}`;
}
