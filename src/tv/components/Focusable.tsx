import {
  forwardRef,
  ButtonHTMLAttributes,
  HTMLAttributes,
  useEffect,
  useRef,
} from "react";
import { scrollBehavior } from "@/lib/scroll";


const FOCUSABLE_SELECTOR =
  '.tv-focusable:not([disabled]):not([aria-hidden="true"]), input.tv-focusable, [data-tv-focusable="true"]';

type FocusableProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  autoFocus?: boolean;
};

/** Focusable button primitive with white focus ring + scale + auto scroll. */
export const TvFocusable = forwardRef<HTMLButtonElement, FocusableProps>(
  ({ className = "", autoFocus, children, onFocus, ...rest }, ref) => {
    const localRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
      if (autoFocus) {
        const el = (ref as React.RefObject<HTMLButtonElement>)?.current ?? localRef.current;
        // Defer so the element exists after layout, then focus + reveal.
        const id = window.setTimeout(() => el?.focus(), 40);
        return () => window.clearTimeout(id);
      }
    }, [autoFocus, ref]);

    return (
      <button
        type="button"
        ref={(node) => {
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
          localRef.current = node;
        }}
        className={`tv-focusable ${className}`}
        onFocus={(e) => {
          e.currentTarget.scrollIntoView({
            block: "nearest",
            inline: "nearest",
            behavior: scrollBehavior(),
          });
          onFocus?.(e);
        }}
        {...rest}
      >
        {children}
      </button>
    );
  }
);
TvFocusable.displayName = "TvFocusable";

/** Horizontal focusable row — arrow keys scroll the container to keep the
 *  focused card in view. Native DPAD is emitted as arrow keys by Android TV. */
export function TvRow({
  title,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { title?: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const onFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (!scrollerRef.current) return;
    const container = scrollerRef.current;
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    if (tRect.left < cRect.left + 100) {
      container.scrollBy({ left: tRect.left - cRect.left - 120, behavior: scrollBehavior() });
    } else if (tRect.right > cRect.right - 100) {
      container.scrollBy({ left: tRect.right - cRect.right + 120, behavior: scrollBehavior() });
    }
  };

  return (
    <div {...rest}>
      {title && <div className="tv-row-title">{title}</div>}
      <div ref={scrollerRef} className="tv-row-scroll" onFocus={onFocus}>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Spatial (D-Pad) navigation                                         */
/* ------------------------------------------------------------------ */

interface Rect {
  el: HTMLElement;
  cx: number;
  cy: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function visibleFocusables(): Rect[] {
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  );
  const out: Rect[] = [];
  for (const el of nodes) {
    if (el.hasAttribute("disabled")) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    out.push({
      el,
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
    });
  }
  return out;
}

function pickNeighbour(
  from: Rect,
  candidates: Rect[],
  dir: "up" | "down" | "left" | "right",
): HTMLElement | null {
  let best: { el: HTMLElement; score: number } | null = null;

  for (const c of candidates) {
    if (c.el === from.el) continue;

    // Primary axis distance must be positive in the travel direction.
    let primary: number;
    let secondary: number;
    if (dir === "left") {
      primary = from.cx - c.cx;
      secondary = Math.abs(from.cy - c.cy);
      if (c.right > from.left + 4) continue;
    } else if (dir === "right") {
      primary = c.cx - from.cx;
      secondary = Math.abs(from.cy - c.cy);
      if (c.left < from.right - 4) continue;
    } else if (dir === "up") {
      primary = from.cy - c.cy;
      secondary = Math.abs(from.cx - c.cx);
      if (c.bottom > from.top + 4) continue;
    } else {
      primary = c.cy - from.cy;
      secondary = Math.abs(from.cx - c.cx);
      if (c.top < from.bottom - 4) continue;
    }
    if (primary <= 0) continue;

    // Prefer aligned items strongly, then the closest along the axis.
    const score = primary + secondary * 2.2;
    if (!best || score < best.score) best = { el: c.el, score };
  }

  return best?.el ?? null;
}

/**
 * Global D-Pad handler. Chromium's WebView does not ship spatial navigation by
 * default, which is why several TV pages could not be driven with the remote.
 * This gives every screen (rows, grids, dialogs, forms, the player) predictable
 * focus movement with no dead-ends: if nothing is focused, the first focusable
 * is picked; if a direction has no candidate, focus simply stays put.
 */
export function useSpatialNavigation(enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const onKey = (e: KeyboardEvent) => {
      const dir =
        e.key === "ArrowUp"
          ? "up"
          : e.key === "ArrowDown"
            ? "down"
            : e.key === "ArrowLeft"
              ? "left"
              : e.key === "ArrowRight"
                ? "right"
                : null;
      if (!dir) return;

      const active = document.activeElement as HTMLElement | null;

      // Let text inputs consume horizontal keys for caret movement.
      if (
        active &&
        (active.tagName === "INPUT" || active.tagName === "TEXTAREA") &&
        (dir === "left" || dir === "right")
      ) {
        return;
      }
      // Sliders / range inputs own left+right too.
      if (active?.getAttribute("role") === "slider") return;
      // Screens that manage their own D-Pad (video player) opt out.
      if (document.body.dataset.tvDpad === "off") return;

      const all = visibleFocusables();
      if (all.length === 0) return;

      const current = all.find((r) => r.el === active);
      if (!current) {
        e.preventDefault();
        all[0].el.focus();
        return;
      }

      const next = pickNeighbour(current, all, dir);
      if (next) {
        e.preventDefault();
        next.focus();
      }
    };

    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [enabled]);
}

/** Focus the first focusable element inside the current screen after a route
 *  change so the remote never lands on "nothing". */
export function useFocusFirst(dep: unknown, containerSelector = ".tv-main") {
  useEffect(() => {
    const id = window.setTimeout(() => {
      const active = document.activeElement as HTMLElement | null;
      if (active && active !== document.body && active.closest(containerSelector)) return;
      const container = document.querySelector(containerSelector);
      const first = container?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      first?.focus();
    }, 220);
    return () => window.clearTimeout(id);
  }, [dep, containerSelector]);
}
