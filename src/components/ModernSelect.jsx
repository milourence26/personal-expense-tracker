import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Modern accessible custom dropdown (replaces stark native OS <select> popups).
 * Supports keyboard navigation (ArrowUp/ArrowDown/Home/End/Enter/Space/Escape),
 * outside-click dismissal, theme-matched rounded popover menus, and mobile safety.
 */
export default function ModernSelect({
  id,
  ariaLabel,
  value,
  options = [],
  onChange,
  variant = "field", // "field" | "pill"
  align = "left", // "left" | "right"
  placeholder = "Select...",
  ariaInvalid,
  ariaDescribedBy,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [resolvedAlign, setResolvedAlign] = useState(align);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const generatedId = useId();
  const triggerId = id ?? `modern-select-${generatedId}`;
  const listboxId = `${triggerId}-listbox`;

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  const computeSafeAlign = () => {
    const rect = triggerRef.current?.getBoundingClientRect?.();
    if (!rect || typeof window === "undefined") return align;
    const minMenuWidth = Math.max(rect.width, 176);
    const viewportWidth = window.innerWidth || 1024;
    if (align === "right" && rect.right - minMenuWidth < 10) {
      return "left";
    }
    if (align === "left" && rect.left + minMenuWidth > viewportWidth - 10) {
      return "right";
    }
    return align;
  };

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const optionNode = listRef.current?.children?.[activeIndex];
    optionNode?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeIndex]);

  const openMenu = () => {
    setResolvedAlign(computeSafeAlign());
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const selectValue = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setActiveIndex((prev) =>
          options.length === 0 ? -1 : (prev + 1) % options.length,
        );
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setActiveIndex((prev) =>
          options.length === 0
            ? -1
            : (prev - 1 + options.length) % options.length,
        );
      }
    } else if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(Math.max(0, options.length - 1));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else if (activeIndex >= 0 && options[activeIndex]) {
        selectValue(options[activeIndex].value);
      }
    } else if (event.key === "Tab" && open) {
      setOpen(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`modern-select modern-select-${variant} ${open ? "is-open" : ""} ${className}`}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        data-value={value}
        className={`modern-select-trigger modern-select-trigger-${variant}`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="modern-select-value">
          {selectedOption?.dotColor && (
            <span
              className="modern-select-dot"
              style={{ background: selectedOption.dotColor }}
              aria-hidden="true"
            />
          )}
          <span className="modern-select-label">
            {selectedOption?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          size={variant === "pill" ? 15 : 16}
          className="modern-select-chevron"
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`modern-select-menu modern-select-align-${resolvedAlign} custom-scroll`}
        >
          {options.map((opt, index) => {
            const isSelected = opt.value === value;
            const isActive = index === activeIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                className={`modern-select-option ${isSelected ? "selected" : ""} ${isActive ? "active" : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => {
                  // Prevent trigger blur before selection fires
                  event.preventDefault();
                }}
                onClick={() => selectValue(opt.value)}
              >
                <span className="modern-select-option-main">
                  {opt.dotColor && (
                    <span
                      className="modern-select-dot"
                      style={{ background: opt.dotColor }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="modern-select-option-text">{opt.label}</span>
                </span>
                {isSelected && (
                  <Check
                    size={15}
                    className="modern-select-check"
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
