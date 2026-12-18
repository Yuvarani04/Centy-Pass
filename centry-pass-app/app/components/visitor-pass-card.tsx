import type { VisitorRecord } from "../data/arrivals";
import { useCentryStore } from "../context/centry-store";
import { buildPassQrPayload } from "../utils/qr";
import { QrCode } from "./qr-code";
import { StatusBadge } from "./status-badge";

interface VisitorPassCardProps {
  visitor?: VisitorRecord;
}

export function VisitorPassCard({ visitor: propVisitor }: VisitorPassCardProps) {
  const { visitors, settings } = useCentryStore();
  const visitor = propVisitor || visitors[0];
  if (!visitor) return null;

  const qrPayload = buildPassQrPayload(visitor);

  return (
    <div className="w-full max-w-90 bg-white border border-[#cbd5e1] rounded-lg overflow-hidden shadow-xs print:shadow-none">
      <div className="flex items-start justify-between gap-2 bg-[#1e3a8a] px-3 py-4 text-white sm:gap-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-base font-bold leading-snug">
            {settings.institutionName}
          </p>
          <p className="text-xs text-[#bfdbfe]">Powered by Centry Pass</p>
        </div>
        <span className="shrink-0 rounded bg-white/15 px-2 py-0.5 text-[11px] font-mono font-medium text-white">
          {visitor.ref}
        </span>
      </div>

      <div className="flex flex-col items-center p-4 text-center sm:p-5">
        {visitor.photoDataUrl ? (
          <img
            src={visitor.photoDataUrl}
            alt={visitor.name}
            className="h-28 w-24 rounded-md object-cover border border-[#cbd5e1]"
          />
        ) : (
          <div className="flex h-28 w-24 items-center justify-center rounded-md bg-[#e2e8f0] border border-[#cbd5e1] text-xl font-bold text-[#334155]">
            {visitor.initials}
          </div>
        )}

        <h2 className="mt-4 break-words text-xl font-bold tracking-wide text-[#0f172a]">
          {visitor.name.toUpperCase()}
        </h2>
        <p className="mt-0.5 text-xs text-[#64748b]">{visitor.organization}</p>

        <p className="mt-2 break-words text-xs text-[#475569]">
          Ref {visitor.ref} · {visitor.date} · {visitor.duration}
        </p>
        <p className="mt-1 break-words text-sm font-medium text-[#0f172a]">
          Meeting: {visitor.host}
        </p>

        <div className="mt-2">
          <StatusBadge status={visitor.status} />
        </div>

        <div className="mt-4">
          <QrCode
            value={qrPayload}
            size={152}
            label={`QR code for ${visitor.name} (${visitor.ref})`}
          />
        </div>

        <p className="mt-2 break-all text-[11px] font-mono text-[#64748b]">
          Token: {visitor.qrToken}
        </p>

        <p className="mt-3 text-[11px] text-[#475569]">
          Wear visibly · Scan QR at the gate · Return at exit · Valid today only
        </p>
      </div>
    </div>
  );
}
