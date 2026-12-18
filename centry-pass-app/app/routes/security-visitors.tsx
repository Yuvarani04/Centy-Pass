import { useState } from "react";
import type { Route } from "./+types/security-visitors";
import { SecurityConsole } from "../components/security-console";
import { FormSelect } from "../components/form-fields";
import { ArrivalsTable } from "../components/arrivals-table";
import { TODAY_LABEL } from "../data/arrivals";
import { useCentryStore } from "../context/centry-store";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Visitors - Security console - Centry Pass" },
    {
      name: "description",
      content: "Security console visitors list with filters and search.",
    },
  ];
}

export default function SecurityVisitors() {
  const {
    visitors,
    employees,
    checkOutVisitor,
  } = useCentryStore();

  const [dateFilter, setDateFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [hostFilter, setHostFilter] = useState("All");
  const [search, setSearch] = useState("");

  const availableDates = [
    "All",
    ...Array.from(new Set([TODAY_LABEL, ...visitors.map((v) => v.date)])),
  ];
  const hostOptions = ["All", ...employees.map((e) => e.name)];

  const filtered = visitors.filter((item) => {
    const matchesDate = dateFilter === "All" || item.date === dateFilter;
    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;
    const matchesHost = hostFilter === "All" || item.host === hostFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.ref.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.mobile.toLowerCase().includes(q) ||
      item.host.toLowerCase().includes(q);
    return (
      matchesDate &&
      matchesStatus &&
      matchesHost &&
      matchesSearch
    );
  });

  return (
    <SecurityConsole activeTab="visitors">
      <div className="grid grid-cols-1 items-end gap-3 rounded-lg border border-[#e2e8f0] bg-white p-3 sm:grid-cols-2 sm:gap-4 sm:p-4 lg:grid-cols-4">
        <FormSelect
          id="dateFilter"
          label="Date"
          value={dateFilter}
          options={availableDates}
          onChange={setDateFilter}
        />
        <FormSelect
          id="statusFilter"
          label="Status"
          value={statusFilter}
          options={[
            "All",
            "Checked In",
            "Arrival Confirmed",
            "Checked Out",
          ]}
          onChange={setStatusFilter}
        />
        <FormSelect
          id="hostFilter"
          label="Person to Meet"
          value={hostFilter}
          options={hostOptions}
          onChange={setHostFilter}
        />
        <div>
          <label
            htmlFor="visitorSearch"
            className="block text-sm font-medium text-[#1e293b] mb-1"
          >
            Search
          </label>
          <input
            id="visitorSearch"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name / mobile / ref"
            className="w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] placeholder-[#94a3b8] focus:border-[#1d4ed8] focus:outline-none"
          />
        </div>
      </div>

      <ArrivalsTable
        title="Visitor Directory"
        rows={filtered}
        onCheckOut={checkOutVisitor}
      />
    </SecurityConsole>
  );
}
