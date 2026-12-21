import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { VisitorRecord } from "../data/arrivals";
import { StatusBadge } from "./status-badge";

interface ArrivalsTableProps {
  title: string;
  rows: VisitorRecord[];
  onCheckOut?: (ref: string) => void;
  paginated?: boolean;
  resetKey?: string;
}

const PAGE_SIZE = 6;

export function ArrivalsTable({
  title,
  rows,
  onCheckOut,
  paginated = false,
  resetKey,
}: ArrivalsTableProps) {
  const [page, setPage] = useState(1);
  const totalPages = paginated
    ? Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
    : 1;
  const currentPage = Math.min(page, totalPages);
  const startIndex = paginated ? (currentPage - 1) * PAGE_SIZE : 0;
  const displayedRows = paginated
    ? rows.slice(startIndex, startIndex + PAGE_SIZE)
    : rows;

  useEffect(() => {
    if (paginated && page > totalPages) {
      setPage(totalPages);
    }
  }, [paginated, page, totalPages]);

  useEffect(() => {
    if (paginated) setPage(1);
  }, [paginated, resetKey]);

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
            {displayedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="py-8 px-4 text-center text-sm text-[#64748b]"
                >
                  No matching visitors found.
                </td>
              </tr>
            ) : (
              displayedRows.map((row) => (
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
      {paginated && (
        <div className="flex flex-col items-start gap-2 border-t border-[#e2e8f0] px-3 py-3 text-xs text-[#475569] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
          <div className="flex flex-col gap-0.5">
            <span>
              Showing {rows.length === 0 ? 0 : startIndex + 1}-
              {Math.min(startIndex + PAGE_SIZE, rows.length)} of {rows.length}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={currentPage === 1}
              className="px-2 py-0.5 rounded cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:bg-[#f1f5f9]"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                aria-current={currentPage === p ? "page" : undefined}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  currentPage === p
                    ? "bg-[#1d4ed8] text-white font-semibold"
                    : "text-[#475569] hover:bg-[#f1f5f9]"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={currentPage === totalPages}
              className="px-2 py-0.5 rounded cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:bg-[#f1f5f9]"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
