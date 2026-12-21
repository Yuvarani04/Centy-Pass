import { useEffect, useState } from "react";
import type { Route } from "./+types/admin-reports";
import { AdminConsole } from "../components/admin-console";
import { FormInput, FormSelect } from "../components/form-fields";
import { TODAY_LABEL } from "../data/arrivals";
import { useCentryStore } from "../context/centry-store";
import { downloadCsv } from "../utils/csv";
import { dateLabelToIso, isoToDateLabel } from "../utils/date";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Reports - Admin console - Centry Pass" },
    {
      name: "description",
      content: "Admin visitor reports, summaries, and export actions.",
    },
  ];
}

interface ReportRow {
  id: string;
  name: string;
  category: "Arrivals" | "Compliance" | "Security";
  period: string;
  records: number;
}

export default function AdminReports() {
  const {
    visitors,
    securityUsers,
    refreshVisitors,
    refreshSecurityUsers,
  } = useCentryStore();
  const [category, setCategory] = useState("All");
  const [fromDate, setFromDate] = useState("2026-12-01");
  const [toDate, setToDate] = useState(dateLabelToIso(TODAY_LABEL));

  useEffect(() => {
    void refreshVisitors();
    void refreshSecurityUsers();
    const intervalId = window.setInterval(() => {
      void refreshVisitors();
      void refreshSecurityUsers();
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [refreshVisitors, refreshSecurityUsers]);

  const todayVisitors = visitors.filter((v) => v.date === TODAY_LABEL);
  const parseReportDate = (value: string) =>
    Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : dateLabelToIso(value));
  const fromTime = parseReportDate(fromDate);
  const toTime = parseReportDate(toDate);
  const visitorsInPeriod = visitors.filter((visitor) => {
    const visitorTime = parseReportDate(dateLabelToIso(visitor.date));
    if (Number.isNaN(visitorTime)) return false;
    if (!Number.isNaN(fromTime) && visitorTime < fromTime) return false;
    if (!Number.isNaN(toTime) && visitorTime > toTime + 86_400_000) return false;
    return true;
  });
  const activeVisitors = visitors.filter(
    (v) =>
      v.status === "Checked In" ||
      v.status === "Arrival Confirmed"
  ).filter((visitor) => visitorsInPeriod.includes(visitor));

  const reports: ReportRow[] = [
    {
      id: "RPT-101",
      name: "Daily Visitor Arrival Log",
      category: "Arrivals",
      period: TODAY_LABEL,
      records: todayVisitors.length,
    },
    {
      id: "RPT-103",
      name: "Active Visitor Passes",
      category: "Compliance",
      period: `${isoToDateLabel(fromDate)} - ${isoToDateLabel(toDate)}`,
      records: activeVisitors.length,
    },
    {
      id: "RPT-104",
      name: "Gate Security Shift Summary",
      category: "Security",
      period: TODAY_LABEL,
      records: securityUsers.length,
    },
  ];

  const filtered = reports.filter(
    (item) => category === "All" || item.category === category
  );

  function handleDownloadReport(report: ReportRow) {
    if (report.id === "RPT-101") {
      downloadCsv(
        "daily-visitor-arrival-log.csv",
        ["Ref", "Name", "Mobile", "Host", "Reg", "Arrival", "Status"],
        todayVisitors.map((v) => [
          v.ref,
          v.name,
          v.mobile,
          v.host,
          v.reg,
          v.arrival || "-",
          v.status,
        ])
      );
      return;
    }

    if (report.id === "RPT-103") {
      downloadCsv(
        "active-visitor-passes.csv",
        ["Ref", "Name", "Host", "Date", "Arrival", "Status"],
        activeVisitors.map((v) => [
          v.ref,
          v.name,
          v.host,
          v.date,
          v.arrival || "-",
          v.status,
        ])
      );
      return;
    }

    downloadCsv(
      "gate-security-shift-summary.csv",
      ["Username", "Officer", "Gate", "Shift", "Status"],
      securityUsers.map((u) => [u.username, u.name, u.gate, u.shift, u.status])
    );
  }

  return (
    <AdminConsole activeNav="reports">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-xl font-bold text-[#0f172a]">Reports</h1>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-md bg-[#1d4ed8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e40af] cursor-pointer"
        >
          Print Summary
        </button>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <FormSelect
          id="reportCategory"
          label="Report Type"
          value={category}
          options={["All", "Arrivals", "Compliance", "Security"]}
          onChange={setCategory}
        />
        <FormInput
          id="reportFrom"
          label="From"
          type="date"
          value={fromDate}
          onChange={setFromDate}
        />
        <FormInput
          id="reportTo"
          label="To"
          type="date"
          value={toDate}
          onChange={setToDate}
        />
      </div>

      <div className="mt-5 bg-white border border-[#e2e8f0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-2xl text-left text-sm">
            <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-xs text-[#475569]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Report ID</th>
                <th className="py-2.5 px-4 font-medium">Report Name</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium">Period</th>
                <th className="py-2.5 px-4 font-medium">Records</th>
                <th className="py-2.5 px-4 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#f8fafc]">
                  <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#0f172a]">
                    {item.id}
                  </td>
                  <td className="py-2.5 px-4 text-[#0f172a]">{item.name}</td>
                  <td className="py-2.5 px-4 text-[#334155]">
                    {item.category}
                  </td>
                  <td className="py-2.5 px-4 text-[#334155]">{item.period}</td>
                  <td className="py-2.5 px-4 text-[#334155]">{item.records}</td>
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleDownloadReport(item)}
                      className="text-sm font-medium text-[#1d4ed8] hover:underline cursor-pointer"
                    >
                      Download CSV
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminConsole>
  );
}
