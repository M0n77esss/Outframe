"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { IconMenu, IconSearch } from "@/components/ui/icons";

/**
 * Botones de búsqueda y menú de la cabecera. Los diálogos (Radix) se cargan bajo demanda:
 * al pasar el ratón, enfocar o tocar el botón. Así no pesan en la carga inicial de cada página.
 */
const SearchDialog = dynamic(() => import("./search-dialog").then((m) => m.SearchDialog), {
  ssr: false,
});
const MobileMenu = dynamic(() => import("./mobile-menu").then((m) => m.MobileMenu), { ssr: false });

const preloadSearch = () => void import("./search-dialog");
const preloadMenu = () => void import("./mobile-menu");

export function MenuButton() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={button}
        type="button"
        className="grid size-10 place-items-center lg:hidden"
        aria-label="Abrir menú"
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={preloadMenu}
        onFocus={preloadMenu}
        onClick={() => {
          setLoaded(true);
          setOpen(true);
        }}
      >
        <IconMenu />
      </button>
      {loaded && (
        <MobileMenu
          open={open}
          onOpenChange={setOpen}
          returnFocus={() => button.current?.focus()}
        />
      )}
    </>
  );
}

export function SearchButton() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const show = () => {
    setLoaded(true);
    setOpen(true);
  };

  // Atajo de teclado: "/" o Ctrl/Cmd + K abren la búsqueda.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        setLoaded(true);
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        ref={button}
        type="button"
        className="flex items-center gap-2 rounded-pildora border border-blanco/30 px-3 py-2 font-etiqueta transition-colors hover:bg-blanco hover:text-negro"
        aria-label="Buscar productos"
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={preloadSearch}
        onFocus={preloadSearch}
        onClick={show}
      >
        <IconSearch size={18} />
        <span className="hidden lg:inline">Buscar</span>
        <kbd className="hidden rounded-sutil border border-current/40 px-1 lg:inline">/</kbd>
      </button>
      {loaded && (
        <SearchDialog
          open={open}
          onOpenChange={setOpen}
          returnFocus={() => button.current?.focus()}
        />
      )}
    </>
  );
}
