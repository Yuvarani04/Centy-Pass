import { Link } from "react-router";
import type { VisitorRecord } from "../data/arrivals";
import { StatusBadge } from "./status-badge";

interface ArrivalsTableProps {
  title: string;
  rows: VisitorRecord[];
  onCheckOut?: (ref: string) => void;
}

export function ArrivalsTable({
  title,
  rows,
  onCheckOut,
}: ArrivalsTableProps) {
  return (
    <div className="mt-6 bg-white border border-[#e2e8f0] rounded-lg overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[#e2e8f0] px-3 py-3 sm:px-4">
        <h2 className="text-sm font-semibold text-[#0f172a]">{title}</h2>
        <span className="text-xs text-[#64748b]">{rows.length} shown</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-232 text-left text-sm">
          <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-xs text-[#475569]">
            <tr>
              <th className="py-2.5 px-4 font-medium">Ref</th>
              <th className="py-2.5 px-4 font-medium">Photo/Name</th>
              <th className="py-2.5 px-4 font-medium">Mobile</th>
              <th className="py-2.5 px-4 font-medium">Host</th>
              <th className="py-2.5 px-4 font-medium">Reg.</th>
              <th className="py-2.5 px-4 font-medium">Arrival</th>
              <th className="py-2.5 px-4 font-medium">Status</th>
              <th className="py-2.5 px-4 font-medium">Purpose</th>
              <th className="py-2.5 px-4 font-medium">Verified By</th>
              <th className="py-2.5 px-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0]">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="py-8 px-4 text-center text-sm text-[#64748b]"
                >
                  No matching visitors found.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.ref} className="hover:bg-[#f8fafc]">
                  <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#334155]">
                    {row.ref}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2.5">
                      {row.photoDataUrl ? (
                        <img
                          src={row.photoDataUrl}
                          alt={row.name}
                          className="h-7 w-7 rounded-full object-cover border border-[#cbd5e1]"
                        />
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e2e8f0] text-xs font-semibold text-[#334155]">
                          {row.initials}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-[#0f172a] leading-tight">
                          {row.name}
                        </p>
                        <p className="text-xs text-[#64748b]">
                          {row.organization}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-[#334155] whitespace-nowrap">
                    {row.mobile}
                  </td>
                  <td className="py-2.5 px-4 text-[#334155]">
                    <span>{row.host}</span>
                  </td>
                  <td className="py-2.5 px-4 text-[#334155]">{row.reg}</td>
                  <td className="py-2.5 px-4 text-[#334155]">
                    {row.arrival || "-"}
                  </td>
                  <td className="py-2.5 px-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-2.5 px-4 text-[#475569]">{row.purpose}</td>
                  <td className="py-2.5 px-4 text-xs text-[#475569]">
                    {row.confirmedBy || "—"}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/visitor-pass?ref=${encodeURIComponent(row.ref)}`}
                        className="text-xs font-medium text-[#1d4ed8] hover:underline"
                      >
                        Pass
                      </Link>
                      {(row.status === "Checked In" ||
                        row.status === "Arrival Confirmed") &&
                        onCheckOut && (
                          <button
                            type="button"
                            onClick={() => onCheckOut(row.ref)}
                            className="text-xs font-medium text-[#475569] hover:text-[#0f172a] hover:underline cursor-pointer"
                          >
                            Check Out
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
