import { forwardRef, ButtonHTMLAttributes, HTMLAttributes, useEffect, useRef } from "react";

type FocusableProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  autoFocus?: boolean;
};

/** Focusable button primitive with white focus ring + scale. */
export const TvFocusable = forwardRef<HTMLButtonElement, FocusableProps>(
  ({ className = "", autoFocus, children, ...rest }, ref) => {
    const localRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
      if (autoFocus) {
        const el = (ref as React.RefObject<HTMLButtonElement>)?.current ?? localRef.current;
        el?.focus();
      }
    }, [autoFocus, ref]);
    return (
      <button
        ref={(node) => {
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
          localRef.current = node;
        }}
        className={`tv-focusable ${className}`}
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
      container.scrollBy({ left: tRect.left - cRect.left - 120, behavior: "smooth" });
    } else if (tRect.right > cRect.right - 100) {
      container.scrollBy({ left: tRect.right - cRect.right + 120, behavior: "smooth" });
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
