"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  IconCategory,
  IconCheck,
  IconChevronDown,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import type { InventoryCategory } from "@/lib/inventory/types";

type CategoryOption = {
  value: string;
  label: string;
  count: number;
};

type CategorySelectProps = {
  categories: InventoryCategory[];
  totalItems: number;
  value: string | null;
  onChange: (slug: string | null) => void;
};

export function CategorySelect({
  categories,
  totalItems,
  value,
  onChange,
}: CategorySelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;

  const options = useMemo<CategoryOption[]>(
    () => [
      { value: "", label: "Semua kategori", count: totalItems },
      ...categories.map((category) => ({
        value: category.slug,
        label: category.name,
        count: category.itemCount ?? 0,
      })),
    ],
    [categories, totalItems],
  );

  const selectedValue = value ?? "";
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === selectedValue),
  );
  const selectedOption = options[selectedIndex] ?? options[0];

  // Tutup panel saat klik di luar area dropdown.
  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  // Jaga opsi aktif tetap terlihat saat navigasi keyboard.
  useEffect(() => {
    if (!open || activeIndex < 0) {
      return;
    }

    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  function openList() {
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  function selectOption(index: number) {
    const option = options[index];

    setOpen(false);

    if (!option) {
      return;
    }

    triggerRef.current?.focus();

    if (option.value === selectedValue) {
      return;
    }

    onChange(option.value === "" ? null : option.value);
  }

  function handleTriggerClick() {
    if (open) {
      setOpen(false);
      return;
    }

    openList();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (!open) {
        openList();
      } else {
        setActiveIndex((index) => (index + 1) % options.length);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (!open) {
        openList();
      } else {
        setActiveIndex(
          (index) => (index - 1 + options.length) % options.length,
        );
      }
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();

      if (open) {
        selectOption(activeIndex);
      } else {
        openList();
      }
      return;
    }

    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(options.length - 1);
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative min-w-0 flex-1 md:w-60 md:flex-none xl:w-64"
      onBlur={(event) => {
        if (
          open &&
          !containerRef.current?.contains(event.relatedTarget as Node | null)
        ) {
          setOpen(false);
        }
      }}
    >
      <span
        id={`${baseId}-label`}
        className="mb-2 block text-sm font-medium text-neutral-800"
      >
        Kategori
      </span>

      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-labelledby={`${baseId}-label ${baseId}-value`}
        aria-activedescendant={
          open ? `${baseId}-option-${activeIndex}` : undefined
        }
        onClick={handleTriggerClick}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex h-11 w-full items-center gap-2 rounded-[10px] border bg-surface px-3.5 text-left text-sm shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-[border-color,box-shadow,background-color] duration-150 focus-visible:outline-none",
          open
            ? "border-blue-500 bg-surface shadow-[0_0_0_4px_rgba(9,104,246,0.12)]"
            : "border-neutral-200 hover:border-neutral-300 focus-visible:border-blue-500 focus-visible:shadow-[0_0_0_4px_rgba(9,104,246,0.12)]",
        )}
      >
        <IconCategory
          size={17}
          stroke={1.8}
          aria-hidden="true"
          className="shrink-0 text-neutral-500"
        />
        <span
          id={`${baseId}-value`}
          className="min-w-0 flex-1 truncate font-medium text-neutral-800"
        >
          {selectedOption?.label ?? "Semua kategori"}
        </span>
        <IconChevronDown
          size={17}
          stroke={2}
          aria-hidden="true"
          className={cn(
            "shrink-0 text-neutral-500 transition-transform duration-200",
            open && "rotate-180 text-blue-600",
          )}
        />
      </button>

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={`${baseId}-label`}
          className="absolute inset-x-0 z-30 mt-2 min-w-[250px] origin-top rounded-xl border border-neutral-200 bg-surface p-1.5 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.22),0_2px_6px_rgba(15,23,42,0.06)]"
        >
          <div className="max-h-[300px] overflow-y-auto overscroll-contain">
            {options.map((option, index) => {
              const selected = option.value === selectedValue;
              const active = index === activeIndex;

              return (
                <button
                  key={option.value || "all"}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  id={`${baseId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectOption(index)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors duration-100",
                    selected
                      ? "bg-blue-50 font-semibold text-blue-700"
                      : "text-neutral-700",
                    active && !selected && "bg-neutral-100",
                    active && selected && "bg-blue-100/70",
                  )}
                >
                  <span className="min-w-0 flex-1 leading-snug">
                    {option.label}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-xs tabular-nums",
                      selected ? "text-blue-600" : "text-neutral-400",
                    )}
                  >
                    {option.count}
                  </span>
                  {selected ? (
                    <IconCheck
                      size={15}
                      stroke={2.4}
                      aria-hidden="true"
                      className="shrink-0 text-blue-600"
                    />
                  ) : (
                    <span aria-hidden="true" className="size-[15px] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
