import type { VisitorStatus } from "../data/arrivals";

const styleMap: Record<VisitorStatus, string> = {
  "Checked In": "bg-[#dbeafe] text-[#1d4ed8] border-[#bfdbfe]",
  "Arrival Confirmed": "bg-[#f0fdf4] text-[#166534] border-[#bbf7d0]",
  "Checked Out": "bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]",
};

export function StatusBadge({ status }: { status: VisitorStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styleMap[status]}`}
    >
      {status}
    </span>
  );
}
