import { useMemo } from "react";
import { generateQrMatrix } from "../utils/qr";

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
}

export function QrCodeSvg({
  value,
  size = 176,
  label = "Visitor pass QR code",
  className = "",
}: QrCodeSvgProps) {
  const matrix = useMemo(() => generateQrMatrix(value), [value]);
  const n = matrix.length;
  const quiet = 2;
  const viewSize = n + quiet * 2;

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      shapeRendering="crispEdges"
      className={`bg-white rounded ${className}`}
    >
      <rect width={viewSize} height={viewSize} fill="#ffffff" />
      {matrix.map((row, rIdx) =>
        row.map((cell, cIdx) =>
          cell === 1 ? (
            <rect
              key={`${rIdx}-${cIdx}`}
              x={cIdx + quiet}
              y={rIdx + quiet}
              width={1}
              height={1}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
}

export { QrCodeSvg as QrCode };
