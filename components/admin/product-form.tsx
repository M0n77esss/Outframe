"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import { duplicateProductAction, saveProductAction, uploadImageAction } from "@/app/admin/actions";
import { slugify, type ProductInput } from "@/lib/admin/product-schema";
import { cn } from "@/lib/utils";
import { buttonClass, Card, inputClass } from "./ui";

type Option = { id: string; name: string };
type Category = Option & { kind: string };
type Variant = ProductInput["variants"][number];
type Photo = ProductInput["images"][number];
type Perfume = NonNullable<ProductInput["perfume"]>;

const EMPTY_PERFUME: Perfume = {
  concentration: "edp",
  ml: 100,
  family: "",
  top: [],
  heart: [],
  base: [],
  longevityMinH: 6,
  longevityMaxH: 8,
  occasions: [],
};

/** "2026-11-20T19:00" (hora de Colombia) ⇄ ISO con -05:00. */
const toLocalInput = (iso: string | null | undefined) =>
  iso ? new Date(new Date(iso).getTime() - 5 * 3_600_000).toISOString().slice(0, 16) : "";
const fromLocalInput = (value: string) => (value ? `${value}:00-05:00` : null);
const splitList = (v: string) =>
  v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export function ProductForm({
  initial,
  id,
  brands,
  categories,
}: {
  initial: ProductInput;
  id?: string;
  brands: Option[];
  categories: Category[];
}) {
  const router = useRouter();
  const [p, setP] = useState<ProductInput>(initial);
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [saved, setSaved] = useState<{ slug: string; status: string } | null>(
    id ? { slug: initial.slug, status: initial.status } : null,
  );
  const [pending, start] = useTransition();
  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) =>
    setP((prev) => ({ ...prev, [key]: value }));
  const category = categories.find((c) => c.id === p.categoryId);
  const isPerfume = category?.kind === "perfume";
  const err = (k: string) => errors[k];

  function save() {
    setMessage(null);
    setErrors({});
    start(async () => {
      const payload: ProductInput = {
        ...p,
        perfume: isPerfume ? (p.perfume ?? EMPTY_PERFUME) : null,
      };
      const res = await saveProductAction(payload, id);
      if (!res.ok) {
        setErrors(res.fields ?? {});
        setMessage({ tone: "error", text: res.error });
        return;
      }
      setSaved({ slug: res.slug, status: p.status });
      setMessage({
        tone: "ok",
        text:
          p.status === "publicado"
            ? "Guardado y publicado en la tienda."
            : "Guardado como borrador.",
      });
      if (!id) router.replace(`/admin/productos/${res.id}?nuevo=1`);
      else router.refresh();
    });
  }

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-28"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 content-start gap-6">
          <Card title="Información">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre" error={err("name")} className="sm:col-span-2">
                {(fid) => (
                  <input
                    id={fid}
                    className={inputClass}
                    value={p.name}
                    aria-invalid={!!err("name") || undefined}
                    onChange={(e) => {
                      set("name", e.target.value);
                      if (!slugTouched) set("slug", slugify(e.target.value));
                    }}
                  />
                )}
              </Field>
              <Field
                label="Enlace (slug)"
                error={err("slug")}
                hint={`/producto/${p.slug || "…"}`}
                className="sm:col-span-2"
              >
                {(fid) => (
                  <input
                    id={fid}
                    className={cn(inputClass, "font-mono")}
                    value={p.slug}
                    aria-invalid={!!err("slug") || undefined}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value.toLowerCase());
                    }}
                  />
                )}
              </Field>
              <Field label="Marca" error={err("brandId")}>
                {(fid) => (
                  <select
                    id={fid}
                    className={inputClass}
                    value={p.brandId}
                    onChange={(e) => set("brandId", e.target.value)}
                    aria-invalid={!!err("brandId") || undefined}
                  >
                    <option value="">Elige…</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Categoría" error={err("categoryId")}>
                {(fid) => (
                  <select
                    id={fid}
                    className={inputClass}
                    value={p.categoryId}
                    onChange={(e) => set("categoryId", e.target.value)}
                    aria-invalid={!!err("categoryId") || undefined}
                  >
                    <option value="">Elige…</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Para">
                {(fid) => (
                  <select
                    id={fid}
                    className={inputClass}
                    value={p.gender}
                    onChange={(e) => set("gender", e.target.value as ProductInput["gender"])}
                  >
                    <option value="hombre">Hombre</option>
                    <option value="mujer">Mujer</option>
                    <option value="unisex">Unisex</option>
                  </select>
                )}
              </Field>
              <Field label="Etiquetas" hint="Separadas por coma: drop, basico…">
                {(fid) => (
                  <input
                    id={fid}
                    className={inputClass}
                    defaultValue={(p.tags ?? []).join(", ")}
                    onBlur={(e) => set("tags", splitList(e.target.value))}
                  />
                )}
              </Field>
              <Field label="Descripción" error={err("description")} className="sm:col-span-2">
                {(fid) => (
                  <textarea
                    id={fid}
                    rows={4}
                    className={cn(inputClass, "h-auto py-2")}
                    value={p.description}
                    aria-invalid={!!err("description") || undefined}
                    onChange={(e) => set("description", e.target.value)}
                  />
                )}
              </Field>
            </div>
          </Card>

          <Photos
            photos={p.images}
            update={(fn) => setP((prev) => ({ ...prev, images: fn(prev.images) }))}
            error={err("images")}
          />

          <Variants
            variants={p.variants}
            productName={p.name}
            isPerfume={isPerfume}
            onChange={(variants) => set("variants", variants)}
            errors={errors}
          />

          {isPerfume && (
            <PerfumeFields
              value={p.perfume ?? EMPTY_PERFUME}
              onChange={(v) => set("perfume", v)}
              errors={errors}
            />
          )}
        </div>

        <div className="grid content-start gap-6">
          <Card title="Precio (COP)">
            <Field label="Precio" error={err("priceCop")}>
              {(fid) => (
                <input
                  id={fid}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100}
                  className={cn(inputClass, "font-mono")}
                  value={p.priceCop || ""}
                  onChange={(e) => set("priceCop", Number(e.target.value))}
                  aria-invalid={!!err("priceCop") || undefined}
                />
              )}
            </Field>
            <Field
              label="Precio anterior (tachado)"
              hint="Opcional. Debe ser mayor."
              error={err("compareAtCop")}
            >
              {(fid) => (
                <input
                  id={fid}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100}
                  className={cn(inputClass, "font-mono")}
                  value={p.compareAtCop ?? ""}
                  onChange={(e) =>
                    set("compareAtCop", e.target.value ? Number(e.target.value) : null)
                  }
                  aria-invalid={!!err("compareAtCop") || undefined}
                />
              )}
            </Field>
          </Card>

          <Card title="Publicación">
            <fieldset className="grid gap-2">
              <legend className="sr-only">Estado</legend>
              {(["borrador", "publicado"] as const).map((s) => (
                <label key={s} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="estado"
                    checked={p.status === s}
                    onChange={() => set("status", s)}
                    className="size-4 accent-azul-medio"
                  />
                  {s === "borrador" ? "Borrador (no se ve en la tienda)" : "Publicado"}
                </label>
              ))}
            </fieldset>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={p.featured}
                onChange={(e) => set("featured", e.target.checked)}
                className="size-4 accent-azul-medio"
              />
              Destacado en la home
            </label>
            <Field
              label="Drop (fecha de salida)"
              hint="Hora de Colombia. Antes de esa fecha se ve con cuenta atrás y no se vende."
              error={err("dropAt")}
            >
              {(fid) => (
                <input
                  id={fid}
                  type="datetime-local"
                  className={inputClass}
                  value={toLocalInput(p.dropAt)}
                  onChange={(e) => set("dropAt", fromLocalInput(e.target.value))}
                />
              )}
            </Field>
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-linea-suave bg-blanco/95 px-4 py-3 backdrop-blur lg:left-56">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            role={message?.tone === "error" ? "alert" : "status"}
            className={cn(
              "text-sm",
              message?.tone === "error" ? "font-semibold text-acento-texto" : "text-texto",
            )}
            data-testid="mensaje-producto"
          >
            {message?.text}
          </p>
          <div className="flex flex-wrap gap-2">
            {saved?.status === "publicado" && (
              <Link
                href={`/producto/${saved.slug}`}
                target="_blank"
                className={buttonClass.secondary}
              >
                Ver en la tienda ↗
              </Link>
            )}
            {id && (
              <button
                type="button"
                className={buttonClass.secondary}
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const res = await duplicateProductAction(id);
                    if (res.ok) router.push(`/admin/productos/${res.id}`);
                    else setMessage({ tone: "error", text: res.error });
                  })
                }
              >
                Duplicar
              </button>
            )}
            <button type="submit" className={buttonClass.primary} disabled={pending}>
              {pending ? "Guardando…" : "Guardar producto"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={cn("grid content-start gap-1", className)}>
      <label htmlFor={id} className="font-etiqueta text-texto-suave">
        {label}
      </label>
      {children(id)}
      {error ? (
        <p role="alert" className="text-xs font-semibold text-acento-texto">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-texto-suave">{hint}</p>
      )}
    </div>
  );
}

/* ───────────── Fotos ───────────── */

function Photos({
  photos,
  update,
  error,
}: {
  photos: Photo[];
  update: (fn: (prev: Photo[]) => Photo[]) => void;
  error?: string;
}) {
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const dragFrom = useRef<number | null>(null);
  const inputId = useId();

  const move = (from: number, to: number) =>
    update((prev) => {
      if (to < 0 || to >= prev.length || from === to) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return next;
    });

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploadError("");
    for (const file of Array.from(files)) {
      setUploading((n) => n + 1);
      const form = new FormData();
      form.set("foto", file);
      const res = await uploadImageAction(form);
      setUploading((n) => n - 1);
      if (!res.ok) {
        setUploadError(`${file.name}: ${res.error}`);
        continue;
      }
      const alt = file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ");
      update((prev) => [...prev, { url: res.url, width: res.width, height: res.height, alt }]);
    }
  }

  return (
    <Card title={`Fotos (${photos.length}/12)`}>
      <p className="-mt-2 text-xs text-texto-suave">
        La primera es la portada. Arrastra para ordenar (o usa ← →). JPG, PNG, WebP o AVIF hasta 8
        MB; las optimizamos a WebP.
      </p>
      {photos.length > 0 && (
        <ol
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
          data-testid="fotos-producto"
        >
          {photos.map((ph, i) => (
            <li
              key={ph.url}
              draggable
              onDragStart={() => (dragFrom.current = i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragFrom.current !== null) move(dragFrom.current, i);
                dragFrom.current = null;
              }}
              className="grid cursor-grab gap-2 border border-linea-suave p-2 active:cursor-grabbing"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-tinta-50">
                <Image src={ph.url} alt="" fill sizes="200px" className="object-cover" />
                {i === 0 && (
                  <span className="absolute top-1 left-1 bg-negro px-1.5 py-0.5 font-etiqueta text-blanco">
                    Portada
                  </span>
                )}
              </div>
              <label className="sr-only" htmlFor={`alt-${i}`}>
                Texto alternativo de la foto {i + 1}
              </label>
              <input
                id={`alt-${i}`}
                className={cn(inputClass, "h-8 text-xs")}
                value={ph.alt}
                placeholder="Describe la foto"
                onChange={(e) => {
                  const alt = e.target.value;
                  update((prev) => prev.map((x, k) => (k === i ? { ...x, alt } : x)));
                }}
              />
              <div className="flex justify-between gap-1 font-etiqueta">
                <button
                  type="button"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                  aria-label={`Mover la foto ${i + 1} antes`}
                  className="px-2 disabled:opacity-30"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => update((prev) => prev.filter((_, k) => k !== i))}
                  className="underline underline-offset-2"
                  aria-label={`Quitar la foto ${i + 1}`}
                >
                  Quitar
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === photos.length - 1}
                  aria-label={`Mover la foto ${i + 1} después`}
                  className="px-2 disabled:opacity-30"
                >
                  →
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={inputId} className={cn(buttonClass.secondary, "cursor-pointer")}>
          Subir fotos
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          className="sr-only"
          data-testid="subir-fotos"
          onChange={(e) => {
            void upload(e.target.files);
            e.target.value = "";
          }}
        />
        {uploading > 0 && (
          <span className="font-etiqueta text-texto-suave">[ Subiendo {uploading}… ]</span>
        )}
      </div>
      {(uploadError || error) && (
        <p role="alert" className="text-xs font-semibold text-acento-texto">
          {uploadError || error}
        </p>
      )}
    </Card>
  );
}

/* ───────────── Variantes ───────────── */

/** SKU sugerido: NOMBRE-COLOR-TALLA-XXX (sufijo por tanda para no chocar con otro producto parecido). */
function skuFor(name: string, color: string, size: string, batch: string) {
  const base = slugify(name)
    .split("-")
    .filter(Boolean)
    .map((w) => w.slice(0, 3))
    .join("")
    .slice(0, 9)
    .toUpperCase();
  const c = slugify(color).replace(/-/g, "").slice(0, 3).toUpperCase();
  const s = size.replace(/[^a-z0-9]/gi, "").toUpperCase();
  return [base || "OUT", c, s, batch].filter(Boolean).join("-");
}

function Variants({
  variants,
  productName,
  isPerfume,
  onChange,
  errors,
}: {
  variants: Variant[];
  productName: string;
  isPerfume: boolean;
  onChange: (v: Variant[]) => void;
  errors: Record<string, string>;
}) {
  const [bulkSizes, setBulkSizes] = useState(isPerfume ? "100 ml" : "S, M, L, XL");
  const [bulkColor, setBulkColor] = useState("Negro");
  const [bulkHex, setBulkHex] = useState("#111111");
  const [bulkStock, setBulkStock] = useState(5);
  const update = (i: number, patch: Partial<Variant>) =>
    onChange(variants.map((v, k) => (k === i ? { ...v, ...patch } : v)));
  const err = Object.entries(errors).find(([k]) => k.startsWith("variants"))?.[1];

  return (
    <Card title={`Tallas y stock (${variants.length})`}>
      <div>
        {/* En el móvil cada variante es una tarjeta (una tabla ancha haría que la página se aleje). */}
        <table className="block w-full text-sm sm:table" data-testid="variantes">
          <thead className="hidden sm:table-header-group">
            <tr className="text-left font-etiqueta text-texto-suave">
              <th className="py-1 pr-2 font-normal">Talla</th>
              <th className="py-1 pr-2 font-normal">Color</th>
              <th className="py-1 pr-2 font-normal">Hex</th>
              <th className="py-1 pr-2 font-normal">SKU</th>
              <th className="py-1 pr-2 font-normal">Stock</th>
              <th className="py-1 font-normal">
                <span className="sr-only">Quitar</span>
              </th>
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {variants.map((v, i) => (
              <tr
                key={v.id ?? `nueva-${i}`}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_4rem] items-center gap-x-2 border-b border-linea-suave py-3 sm:table-row sm:border-0 sm:py-0 [&>td]:block sm:[&>td]:table-cell"
              >
                <td className="py-1 pr-2">
                  <input
                    aria-label={`Talla de la variante ${i + 1}`}
                    className={cn(inputClass, "sm:w-24")}
                    value={v.size}
                    onChange={(e) => update(i, { size: e.target.value })}
                  />
                </td>
                <td className="py-1 pr-2">
                  <input
                    aria-label={`Color de la variante ${i + 1}`}
                    className={cn(inputClass, "sm:w-28")}
                    value={v.colorName}
                    onChange={(e) => update(i, { colorName: e.target.value })}
                  />
                </td>
                <td className="py-1 pr-2">
                  <input
                    aria-label={`Color hexadecimal de la variante ${i + 1}`}
                    type="color"
                    className="h-10 w-12 border-2 border-linea"
                    value={v.colorHex}
                    onChange={(e) => update(i, { colorHex: e.target.value.toUpperCase() })}
                  />
                </td>
                <td className="py-1 pr-2">
                  <input
                    aria-label={`SKU de la variante ${i + 1}`}
                    className={cn(inputClass, "font-mono uppercase sm:w-44")}
                    value={v.sku}
                    aria-invalid={!!errors[`variants.${i}.sku`] || undefined}
                    onChange={(e) => update(i, { sku: e.target.value.toUpperCase() })}
                  />
                </td>
                <td className="py-1 pr-2">
                  <input
                    aria-label={`Stock de la variante ${i + 1}`}
                    type="number"
                    min={0}
                    className={cn(inputClass, "font-mono sm:w-20")}
                    value={v.stock}
                    onChange={(e) => update(i, { stock: Number(e.target.value) })}
                  />
                </td>
                <td className="py-1">
                  <button
                    type="button"
                    className={buttonClass.link}
                    onClick={() => onChange(variants.filter((_, k) => k !== i))}
                    aria-label={`Quitar la variante ${i + 1}`}
                  >
                    Quitar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {err && (
        <p role="alert" className="text-xs font-semibold text-acento-texto">
          {err}
        </p>
      )}
      <fieldset className="grid gap-3 border-t border-linea-suave pt-4 sm:grid-cols-[1fr_8rem_4rem_5rem_auto] sm:items-end">
        <legend className="mb-2 font-etiqueta text-texto-suave">
          Agregar varias tallas de un color
        </legend>
        <label className="grid gap-1 text-xs">
          Tallas (separadas por coma)
          <input
            className={inputClass}
            value={bulkSizes}
            onChange={(e) => setBulkSizes(e.target.value)}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Color
          <input
            className={inputClass}
            value={bulkColor}
            onChange={(e) => setBulkColor(e.target.value)}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Hex
          <input
            type="color"
            className="h-10 w-full border-2 border-linea"
            value={bulkHex}
            onChange={(e) => setBulkHex(e.target.value)}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Stock c/u
          <input
            type="number"
            min={0}
            className={inputClass}
            value={bulkStock}
            onChange={(e) => setBulkStock(Number(e.target.value))}
          />
        </label>
        <button
          type="button"
          className={buttonClass.secondary}
          onClick={() => {
            const sizes = splitList(bulkSizes);
            const batch = Math.random().toString(36).slice(2, 5).toUpperCase();
            const taken = new Set(variants.map((v) => `${v.size}|${v.colorName}`));
            const added = sizes
              .filter((s) => !taken.has(`${s}|${bulkColor}`))
              .map((size) => ({
                size,
                colorName: bulkColor,
                colorHex: bulkHex.toUpperCase(),
                sku: skuFor(productName, bulkColor, size, batch),
                stock: bulkStock,
              }));
            onChange([...variants, ...added]);
          }}
        >
          Agregar tallas
        </button>
      </fieldset>
    </Card>
  );
}

/* ───────────── Perfume ───────────── */

function PerfumeFields({
  value,
  onChange,
  errors,
}: {
  value: Perfume;
  onChange: (v: Perfume) => void;
  errors: Record<string, string>;
}) {
  const set = <K extends keyof Perfume>(k: K, v: Perfume[K]) => onChange({ ...value, [k]: v });
  const listField = (k: "top" | "heart" | "base" | "occasions", label: string) => (
    <label className="grid gap-1 text-xs">
      {label}
      <input
        className={inputClass}
        defaultValue={(value[k] ?? []).join(", ")}
        onBlur={(e) => set(k, splitList(e.target.value))}
      />
    </label>
  );
  return (
    <Card title="Perfume">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1 text-xs">
          Concentración
          <select
            className={inputClass}
            value={value.concentration}
            onChange={(e) => set("concentration", e.target.value as Perfume["concentration"])}
          >
            <option value="edt">Eau de toilette</option>
            <option value="edp">Eau de parfum</option>
            <option value="extrait">Extrait</option>
            <option value="parfum">Parfum</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Mililitros
          <input
            type="number"
            min={1}
            className={inputClass}
            value={value.ml}
            onChange={(e) => set("ml", Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Familia olfativa
          <input
            className={inputClass}
            value={value.family}
            onChange={(e) => set("family", e.target.value)}
            aria-invalid={!!errors["perfume.family"] || undefined}
          />
        </label>
        {listField("top", "Notas de salida")}
        {listField("heart", "Notas de corazón")}
        {listField("base", "Notas de fondo")}
        <label className="grid gap-1 text-xs">
          Duración mín. (h)
          <input
            type="number"
            min={1}
            className={inputClass}
            value={value.longevityMinH}
            onChange={(e) => set("longevityMinH", Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Duración máx. (h)
          <input
            type="number"
            min={1}
            className={inputClass}
            value={value.longevityMaxH}
            onChange={(e) => set("longevityMaxH", Number(e.target.value))}
          />
        </label>
        {listField("occasions", "Ocasiones")}
      </div>
      {Object.entries(errors).some(([k]) => k.startsWith("perfume")) && (
        <p role="alert" className="text-xs font-semibold text-acento-texto">
          {Object.entries(errors).find(([k]) => k.startsWith("perfume"))?.[1]}
        </p>
      )}
    </Card>
  );
}
