import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/admin-visitors";
import { AdminConsole } from "../components/admin-console";
import { FormInput, FormSelect } from "../components/form-fields";
import { StatusBadge } from "../components/status-badge";
import { TODAY_LABEL } from "../data/arrivals";
import { useCentryStore } from "../context/centry-store";
import { downloadCsv } from "../utils/csv";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Visitor Management - Admin console - Centry Pass" },
    {
      name: "description",
      content: "Admin visitor management list, filters, export, and pagination.",
    },
  ];
}

const PAGE_SIZE = 6;

export default function AdminVisitors() {
  const { visitors, employees } = useCentryStore();

  const [search, setSearch] = useState("");
  const [datePreset, setDatePreset] = useState<"Today" | "All">("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [hostFilter, setHostFilter] = useState("All");
  const [page, setPage] = useState(1);

  const hostOptions = ["All", ...employees.map((e) => e.name)];

  const filtered = visitors.filter((item) => {
    const matchesPreset =
      datePreset === "All" || item.date === TODAY_LABEL;
    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;
    const matchesHost = hostFilter === "All" || item.host === hostFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.ref.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.mobile.toLowerCase().includes(q) ||
      item.host.toLowerCase().includes(q) ||
      item.organization.toLowerCase().includes(q);
    return (
      matchesPreset &&
      matchesStatus &&
      matchesHost &&
      matchesSearch
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  function handleExportCsv() {
    downloadCsv(
      "centry-pass-visitors.csv",
      [
        "Ref",
        "Name",
        "Mobile",
        "Organization",
        "Host",
        "Purpose",
        "Date",
        "Registered",
        "Arrival",
        "Checkout",
        "Status",
      ],
      filtered.map((v) => [
        v.ref,
        v.name,
        v.mobile,
        v.organization,
        v.host,
        v.purpose,
        v.date,
        v.reg,
        v.arrival || "-",
        v.checkout || "-",
        v.status,
      ])
    );
  }

  return (
    <AdminConsole activeNav="visitors">
      <div className="screen-only-visitors">
        <h1 className="text-xl font-bold text-[#0f172a] mb-4">
          Visitor Management
        </h1>

        <div className="space-y-4 rounded-lg border border-[#e2e8f0] bg-white p-3 sm:p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
            <FormInput
              id="search"
              label="Search"
              placeholder="Name / mobile / ref"
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
            />
            <FormSelect
              id="status"
              label="Status"
              value={statusFilter}
              options={[
                "All",
                "Checked In",
                "Arrival Confirmed",
                "Checked Out",
              ]}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            />
            <FormSelect
              id="personToMeet"
              label="Person to Meet"
              value={hostFilter}
              options={hostOptions}
              onChange={(v) => {
                setHostFilter(v);
                setPage(1);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {(["Today", "All"] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setDatePreset(preset);
                    setPage(1);
                  }}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    datePreset === preset
                      ? "border-[#1d4ed8] bg-[#1d4ed8] text-white"
                      : "border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f8fafc]"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="rounded-md border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc] cursor-pointer"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-md border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-medium text-[#0f172a] hover:bg-[#f8fafc] cursor-pointer"
              >
                Print List
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 bg-white border border-[#e2e8f0] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-4xl text-left text-sm">
            <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-xs text-[#475569]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Ref</th>
                <th className="py-2.5 px-4 font-medium">Photo/Name</th>
                <th className="py-2.5 px-4 font-medium">Mobile</th>
                <th className="py-2.5 px-4 font-medium">Person to meet</th>
                <th className="py-2.5 px-4 font-medium">Date / Reg.</th>
                <th className="py-2.5 px-4 font-medium">Arrival</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {paged.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-8 px-4 text-center text-sm text-[#64748b]"
                  >
                    No visitors match the current filters.
                  </td>
                </tr>
              ) : (
                paged.map((row) => (
                  <tr key={row.ref} className="hover:bg-[#f8fafc]">
                    <td className="py-2.5 px-4 font-mono text-xs text-[#334155]">
                      {row.ref}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e2e8f0] text-xs font-semibold text-[#334155]">
                          {row.initials}
                        </span>
                        <div>
                          <p className="font-medium text-[#0f172a] leading-tight">
                            {row.name}
                          </p>
                          <p className="text-xs text-[#64748b]">
                            {row.organization}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-[#334155]">{row.mobile}</td>
                    <td className="py-2.5 px-4 text-[#334155]">
                      <span>{row.host}</span>
                    </td>
                    <td className="py-2.5 px-4 text-[#334155]">
                      <span>{row.reg}</span>
                      <span className="block text-xs text-[#64748b]">
                        {row.date}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#334155]">
                      {row.arrival || "-"}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap space-x-3">
                      <Link
                        to={`/confirm-arrival?ref=${encodeURIComponent(row.ref)}`}
                        className="text-sm font-medium text-[#1d4ed8] hover:underline"
                      >
                        View
                      </Link>
                      <Link
                        to={`/visitor-pass?ref=${encodeURIComponent(row.ref)}`}
                        className="text-sm font-medium text-[#475569] hover:text-[#0f172a] hover:underline"
                      >
                        Pass
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            </table>
          </div>
        </div>
        <div className="flex flex-col items-start gap-2 border-t border-[#e2e8f0] px-3 py-3 text-xs text-[#475569] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
          <span>
            Showing {filtered.length === 0 ? 0 : startIndex + 1}-
            {Math.min(startIndex + PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  currentPage === p
                    ? "bg-[#1d4ed8] text-white font-semibold"
                    : "text-[#475569] hover:bg-[#f1f5f9]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="visitor-print-report">
      <h1>Visitor Report</h1>
      <p>
        {filtered.length} record(s) · Date filter: {datePreset} · Status:{" "}
        {statusFilter} · Person to meet: {hostFilter}
      </p>
      <table>
        <thead>
          <tr>
            <th>Ref</th>
            <th>Name</th>
            <th>Mobile</th>
            <th>Person to meet</th>
            <th>Date / Reg.</th>
            <th>Arrival</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((row) => (
            <tr key={row.ref}>
              <td>{row.ref}</td>
              <td>{row.name}</td>
              <td>{row.mobile}</td>
              <td>{row.host}</td>
              <td>{row.date} / {row.reg}</td>
              <td>{row.arrival || "-"}</td>
              <td>{row.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </section>
    </AdminConsole>
  );
}
