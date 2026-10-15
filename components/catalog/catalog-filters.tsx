"use client";

import { Dialog } from "radix-ui";
import { useId, useState, type ReactNode } from "react";
import { IconCheck, IconClose, IconFilter } from "@/components/ui/icons";
import {
  activeFilterCount,
  CONCENTRATION_LABELS,
  GENDER_LABELS,
  SORT_LABELS,
} from "@/lib/catalog/filters";
import type { CatalogFilters, Facets, SortKey } from "@/lib/catalog/types";
import { formatCOP } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useCatalogNav } from "./catalog-shell";

type Options = { perfume: boolean; genderFilter: boolean; categoryFilter: boolean };

type ListKey = "categoria" | "marca" | "talla" | "color" | "genero" | "familia" | "concentracion";

const PRICE_RANGES: { label: string; min?: number; max?: number }[] = [
  { label: `Hasta ${formatCOP(200000)}`, max: 200000 },
  { label: `${formatCOP(200000)} – ${formatCOP(500000)}`, min: 200000, max: 500000 },
  { label: `${formatCOP(500000)} – ${formatCOP(800000)}`, min: 500000, max: 800000 },
  { label: `Más de ${formatCOP(800000)}`, min: 800000 },
];

function useToggle() {
  const { filters, update } = useCatalogNav();
  return (key: ListKey, value: string) => {
    const current = filters[key] as string[];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    update({ [key]: next } as Partial<CatalogFilters>);
  };
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <fieldset className="border-t border-linea-suave py-5" aria-labelledby={id}>
      <legend id={id} className="float-left mb-3 w-full font-etiqueta text-texto-suave">
        {title}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

function CheckRow({
  label,
  count,
  checked,
  onChange,
}: {
  label: string;
  count?: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-1.5 text-sm hover:text-acento-texto">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          "grid size-5 place-items-center border-2 border-linea transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--foco)]",
          checked && "bg-texto text-fondo",
        )}
      >
        {checked && <IconCheck size={14} strokeWidth={3} />}
      </span>
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="font-etiqueta text-texto-suave">{count}</span>}
    </label>
  );
}

/** Todos los grupos de filtros (se usan en el panel lateral y en la hoja inferior). */
export function FilterGroups({ facets, options }: { facets: Facets; options: Options }) {
  const { filters, update } = useCatalogNav();
  const toggle = useToggle();

  return (
    <div>
      {options.categoryFilter && facets.categorias.length > 1 && (
        <Group title="Categoría">
          {facets.categorias.map((c) => (
            <CheckRow
              key={c.value}
              label={c.label}
              count={c.count}
              checked={filters.categoria.includes(c.value)}
              onChange={() => toggle("categoria", c.value)}
            />
          ))}
        </Group>
      )}
      {options.genderFilter && facets.generos.length > 1 && (
        <Group title="Género">
          <div className="flex flex-wrap gap-2">
            {facets.generos.map((g) => (
              <button
                key={g.value}
                type="button"
                aria-pressed={filters.genero.includes(g.value)}
                onClick={() => toggle("genero", g.value)}
                className="rounded-pildora border border-linea px-4 py-2 font-etiqueta transition-colors hover:bg-texto hover:text-fondo aria-pressed:bg-texto aria-pressed:text-fondo"
              >
                {GENDER_LABELS[g.value]}
              </button>
            ))}
          </div>
        </Group>
      )}
      {facets.marcas.length > 1 && (
        <Group title="Marca">
          {facets.marcas.map((m) => (
            <CheckRow
              key={m.value}
              label={m.label}
              count={m.count}
              checked={filters.marca.includes(m.value)}
              onChange={() => toggle("marca", m.value)}
            />
          ))}
        </Group>
      )}
      {options.perfume && facets.familias.length > 0 && (
        <Group title="Familia olfativa">
          {facets.familias.map((f) => (
            <CheckRow
              key={f.value}
              label={f.value}
              count={f.count}
              checked={filters.familia.includes(f.value)}
              onChange={() => toggle("familia", f.value)}
            />
          ))}
        </Group>
      )}
      {options.perfume && facets.concentraciones.length > 0 && (
        <Group title="Concentración">
          {facets.concentraciones.map((c) => (
            <CheckRow
              key={c.value}
              label={CONCENTRATION_LABELS[c.value]}
              count={c.count}
              checked={filters.concentracion.includes(c.value)}
              onChange={() => toggle("concentracion", c.value)}
            />
          ))}
        </Group>
      )}
      {!options.perfume && facets.tallas.length > 1 && (
        <Group title="Talla">
          <div className="grid grid-cols-4 gap-2">
            {facets.tallas.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={filters.talla.includes(t.value)}
                onClick={() => toggle("talla", t.value)}
                className="h-10 border border-linea font-mono text-sm transition-colors hover:bg-texto hover:text-fondo aria-pressed:bg-texto aria-pressed:text-fondo"
              >
                {t.value}
              </button>
            ))}
          </div>
        </Group>
      )}
      {facets.colores.length > 1 && (
        <Group title="Color">
          <div className="flex flex-wrap gap-2">
            {facets.colores.map((c) => {
              const on = filters.color.includes(c.value);
              return (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle("color", c.value)}
                  className={cn(
                    "flex items-center gap-2 rounded-pildora border px-3 py-1.5 text-xs transition-colors",
                    on
                      ? "border-texto bg-texto text-fondo"
                      : "border-linea-suave hover:border-texto",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="size-3.5 rounded-full border border-texto/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.value}
                </button>
              );
            })}
          </div>
        </Group>
      )}
      <Group title="Precio">
        <div className="grid gap-1">
          {PRICE_RANGES.map((r) => {
            const on = filters.min === r.min && filters.max === r.max;
            return (
              <CheckRow
                key={r.label}
                label={r.label}
                checked={on}
                onChange={() =>
                  update(on ? { min: undefined, max: undefined } : { min: r.min, max: r.max })
                }
              />
            );
          })}
        </div>
        <p className="mt-2 font-etiqueta text-texto-suave">
          De {formatCOP(facets.precio.min)} a {formatCOP(facets.precio.max)}
        </p>
      </Group>
    </div>
  );
}

/** Chips de filtros activos con botón para quitar cada uno. */
export function ActiveFilters({ facets }: { facets: Facets }) {
  const { filters, update, reset } = useCatalogNav();
  const toggle = useToggle();
  const label = (key: ListKey, value: string) => {
    if (key === "marca") return facets.marcas.find((m) => m.value === value)?.label ?? value;
    if (key === "categoria")
      return facets.categorias.find((c) => c.value === value)?.label ?? value;
    if (key === "genero") return GENDER_LABELS[value as keyof typeof GENDER_LABELS] ?? value;
    if (key === "concentracion")
      return CONCENTRATION_LABELS[value as keyof typeof CONCENTRATION_LABELS] ?? value;
    if (key === "talla") return `Talla ${value}`;
    return value;
  };
  const keys: ListKey[] = [
    "categoria",
    "genero",
    "marca",
    "familia",
    "concentracion",
    "talla",
    "color",
  ];
  const chips = keys.flatMap((k) => (filters[k] as string[]).map((v) => ({ k, v })));
  const hasPrice = filters.min !== undefined || filters.max !== undefined;
  if (!chips.length && !hasPrice) return null;

  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Filtros activos">
      {chips.map(({ k, v }) => (
        <li key={`${k}:${v}`}>
          <button
            type="button"
            onClick={() => toggle(k, v)}
            className="flex items-center gap-2 bg-texto px-3 py-1.5 font-etiqueta text-fondo hover:bg-azul-cielo hover:text-negro"
            aria-label={`Quitar filtro ${label(k, v)}`}
          >
            {label(k, v)} <IconClose size={12} strokeWidth={3} />
          </button>
        </li>
      ))}
      {hasPrice && (
        <li>
          <button
            type="button"
            onClick={() => update({ min: undefined, max: undefined })}
            className="flex items-center gap-2 bg-texto px-3 py-1.5 font-etiqueta text-fondo hover:bg-azul-cielo hover:text-negro"
            aria-label="Quitar filtro de precio"
          >
            {filters.min !== undefined ? formatCOP(filters.min) : "$ 0"} –{" "}
            {filters.max !== undefined ? formatCOP(filters.max) : "más"}
            <IconClose size={12} strokeWidth={3} />
          </button>
        </li>
      )}
      <li>
        <button
          type="button"
          onClick={reset}
          className="px-2 font-etiqueta underline underline-offset-4 hover:text-acento-texto"
        >
          Limpiar todo
        </button>
      </li>
    </ul>
  );
}

export function SortSelect() {
  const { filters, update } = useCatalogNav();
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="hidden font-etiqueta text-texto-suave sm:inline">
        Ordenar
      </label>
      <select
        id={id}
        value={filters.orden}
        onChange={(e) => update({ orden: e.target.value as SortKey })}
        className="h-10 cursor-pointer appearance-none border border-linea bg-fondo bg-[length:12px] bg-[right_0.75rem_center] bg-no-repeat pr-9 pl-3 font-etiqueta"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='3'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        }}
        aria-label="Ordenar productos"
      >
        {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
          <option key={key} value={key}>
            {SORT_LABELS[key]}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Botón + hoja inferior de filtros para móvil y tablet. */
export function FiltersSheet({
  facets,
  options,
  total,
}: {
  facets: Facets;
  options: Options;
  total: number;
}) {
  const { filters, pending, reset } = useCatalogNav();
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(filters);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="flex h-10 items-center gap-2 border border-linea px-4 font-etiqueta lg:hidden">
        <IconFilter size={18} /> Filtrar
        {count > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-azul-cielo text-[10px] text-negro">
            {count}
          </span>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-negro/60 motion-ok:data-[state=open]:animate-[vt-fundido_200ms_ease-out]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[100] flex max-h-[88dvh] flex-col bg-blanco text-negro motion-ok:data-[state=open]:animate-[hoja-sube_420ms_var(--ease-out-expo)]"
        >
          <div className="mx-auto mt-3 h-1 w-12 rounded-full bg-tinta-300" aria-hidden="true" />
          <div className="flex items-center justify-between px-5 pt-3 pb-2">
            <Dialog.Title className="font-titular text-xl">Filtrar</Dialog.Title>
            <Dialog.Close className="grid size-10 place-items-center" aria-label="Cerrar filtros">
              <IconClose />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5">
            <FilterGroups facets={facets} options={options} />
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-3 border-t border-tinta-100 p-4">
            <button
              type="button"
              onClick={reset}
              className="h-12 px-4 font-etiqueta underline underline-offset-4"
            >
              Limpiar
            </button>
            <Dialog.Close className="h-12 bg-azul-cielo font-titular text-sm text-negro">
              {pending ? "Buscando…" : `Ver ${total} ${total === 1 ? "producto" : "productos"}`}
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
