import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import type { Route } from "./+types/admin-dashboard";
import { AdminConsole } from "../components/admin-console";
import { useCentryStore } from "../context/centry-store";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Admin Dashboard - Takshashila University" }];
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { visitors, hydrated, activeOperator, activeRole } = useCentryStore();

  useEffect(() => {
    if (!hydrated) return;
    if (!activeOperator) {
      navigate("/sign-in", { replace: true });
    } else if (activeRole && activeRole !== "admin") {
      navigate("/security-dashboard", { replace: true });
    }
  }, [hydrated, activeOperator, activeRole, navigate]);

  const checkedIn = visitors.filter((v) => v.status === "Checked In").length;
  const arrivalConfirmed = visitors.filter((v) => v.status === "Arrival Confirmed").length;
  const checkedOut = visitors.filter((v) => v.status === "Checked Out").length;
  const stats = [
    { label: "Total Visitors", value: visitors.length, note: "Registered visitor passes", tone: "blue", icon: "♙" },
    { label: "Currently Checked In", value: checkedIn, note: "Awaiting arrival confirmation", tone: "indigo", icon: "↗" },
    { label: "Arrival Confirmed", value: arrivalConfirmed, note: "Visitor arrival verified", tone: "emerald", icon: "✓" },
    { label: "Checked Out", value: checkedOut, note: "Visits completed", tone: "slate", icon: "↙" },
  ];
  const tone: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
  };

  return (
    <AdminConsole activeNav="dashboard">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-blue-600">Administration / Overview</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor campus visitors, arrivals and access activity.</p>
        
        </div>
        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          <Link to="/admin-visitors" className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700">View all visitors <span className="ml-2">→</span></Link>
        </div>
      </div>

      <section className="mb-7 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/50 sm:p-5">
            <div className="flex items-start justify-between">
              <p className="pr-2 text-sm font-medium text-slate-500">{stat.label}</p>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ring-1 ${tone[stat.tone]}`}>{stat.icon}</span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950">{stat.value}</p>
            <p className="mt-1 text-xs text-slate-400">{stat.note}</p>
          </div>
        ))}
      </section>

      <section className="mb-7">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div><h2 className="font-semibold text-slate-900">Campus Visitor &amp; Host Verification</h2><p className="mt-1 text-xs text-slate-500">Latest visitor activity and confirmation status</p></div>
            <Link to="/admin-visitors" className="text-xs font-semibold text-blue-600 hover:text-blue-700">View directory →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead><tr className="border-y border-slate-100 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><th className="py-3 pr-4">Pass ID</th><th className="py-3 pr-4">Visitor</th><th className="py-3 pr-4">Person to meet</th><th className="py-3 pr-4">Purpose</th><th className="py-3 pr-4">Status</th><th className="py-3">Confirmed by</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {visitors.length === 0 ? <tr><td colSpan={6} className="py-10 text-center text-sm text-slate-400">No visitor registrations yet.</td></tr> : visitors.slice(0, 8).map((v) => (
                  <tr key={v.ref} className="hover:bg-slate-50/70"><td className="whitespace-nowrap py-3.5 pr-4 font-semibold text-slate-700">{v.ref}</td><td className="py-3.5 pr-4"><p className="font-semibold text-slate-800">{v.name}</p><p className="text-xs text-slate-400">{v.mobile}</p></td><td className="py-3.5 pr-4 text-slate-600">{v.host}</td><td className="py-3.5 pr-4 text-slate-500">{v.purpose}</td><td className="py-3.5 pr-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${v.status === "Arrival Confirmed" ? "bg-emerald-50 text-emerald-700" : v.status === "Checked In" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{v.status}</span></td><td className="py-3.5 text-xs text-slate-500">{v.confirmedBy?.trim() && v.confirmedBy.trim().toLowerCase() !== "pending" ? v.confirmedBy : <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">Pending</span>}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </AdminConsole>
  );
}