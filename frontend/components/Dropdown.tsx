"use client";

import { useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";

interface DropdownProps {
  /** `<li>` 的 class（原站為 `dropdown`、`dropdown active` 等） */
  className: string;
  id?: string;
  /** 觸發連結的 title 屬性 */
  title?: string;
  /** 觸發連結內容 */
  toggle: ReactNode;
  /** 下拉選單本體，必須是 `<ul className="dropdown-menu">`（Bootstrap 以 `.open > .dropdown-menu` 顯示） */
  children: ReactNode;
}

/** 重現 Bootstrap 3 的下拉選單：點擊切換 `.open`，點選單外或選項後關閉。 */
export function Dropdown({ className, id, title, toggle, children }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (event: globalThis.MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [open]);

  const handleItemClick = (event: MouseEvent<HTMLLIElement>) => {
    if ((event.target as Element).closest(".dropdown-menu a")) setOpen(false);
  };

  return (
    <li
      ref={ref}
      id={id}
      className={open ? `${className} open` : className}
      itemProp="name"
      onClick={handleItemClick}
    >
      <a
        itemProp="url"
        href="#"
        className="dropdown-toggle"
        title={title}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          setOpen((value) => !value);
        }}
      >
        {toggle}
      </a>
      {children}
    </li>
  );
}
