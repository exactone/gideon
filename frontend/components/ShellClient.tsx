"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

/** 原站 slidebars 設定 `data-sb-width="65%"` */
const SLIDEBAR_WIDTH = "65%";
/** 原站 main.js：捲動超過 30px 時 body 加上 `sticky-header` */
const STICKY_OFFSET = 30;

const SlidebarContext = createContext<() => void>(() => {});

interface ShellClientProps {
  /** 手機版右側滑出選單內容 */
  slidebar: ReactNode;
  children: ReactNode;
}

/** 重現原站 slidebars（手機側欄）與 sticky header 行為。 */
export function ShellClient({ slidebar, children }: ShellClientProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = () =>
      document.body.classList.toggle("sticky-header", window.scrollY >= STICKY_OFFSET);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("sb-active", open);
  }, [open]);

  return (
    <SlidebarContext.Provider value={() => setOpen((value) => !value)}>
      <div
        className={open ? "sb-slidebar sb-right sb-width-custom sb-active" : "sb-slidebar sb-right sb-width-custom"}
        style={{ width: SLIDEBAR_WIDTH }}
        onClick={(event) => {
          if ((event.target as Element).closest("a:not(.dropdown-toggle)")) setOpen(false);
        }}
      >
        {slidebar}
      </div>
      <div
        className="sb-site"
        style={open ? { transform: `translate(-${SLIDEBAR_WIDTH})` } : undefined}
        onClick={open ? () => setOpen(false) : undefined}
      >
        {children}
      </div>
    </SlidebarContext.Provider>
  );
}

/** 手機版右上角選單按鈕 */
export function SlidebarToggle() {
  const toggle = useContext(SlidebarContext);
  return (
    <button
      type="button"
      className="collapsed sb-toggle-right"
      aria-label="Menu"
      onClick={(event) => {
        event.stopPropagation();
        toggle();
      }}
    >
      <i className="fa fa-bars" aria-hidden="true" />
    </button>
  );
}
