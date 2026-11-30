export function PanelDivider({
  name,
  width,
  resize,
  reverse,
  className,
  min = 96,
  max = 560,
}: {
  name: string;
  width: number;
  resize: (v: number) => void;
  reverse?: boolean;
  className: string;
  min?: number;
  max?: number;
}) {
  const clamp = (v: number) => resize(Math.min(max, Math.max(min, v)));
  return (
    <div
      className={className}
      role="separator"
      tabIndex={0}
      aria-label={name}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      onKeyDown={(e) => {
        if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
          e.preventDefault();
          e.stopPropagation();
          if (e.key === "Home" || e.key === "End") {
            clamp(e.key === "Home" ? min : max);
            return;
          }
          clamp(
            width + (e.key === "ArrowRight" ? 16 : -16) * (reverse ? -1 : 1),
          );
        }
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.origin = String(e.clientX);
        e.currentTarget.dataset.width = String(width);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          clamp(
            Number(e.currentTarget.dataset.width) +
              (e.clientX - Number(e.currentTarget.dataset.origin)) *
                (reverse ? -1 : 1),
          );
      }}
    />
  );
}
