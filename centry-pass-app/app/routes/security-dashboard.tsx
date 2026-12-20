import { useEffect } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/security-dashboard";
import { ArrivalsTable } from "../components/arrivals-table";
import { SecurityConsole } from "../components/security-console";
import { useCentryStore } from "../context/centry-store";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Security Dashboard - Takshashila University" }];
}

export default function SecurityDashboard() {
  const navigate = useNavigate();
  const {
    visitors,
    checkOutVisitor,
    hydrated,
    activeOperator,
    activeRole,
  } = useCentryStore();

  useEffect(() => {
    if (!hydrated) return;
    if (!activeOperator) {
      navigate("/sign-in", { replace: true });
    } else if (activeRole && activeRole !== "security") {
      navigate("/admin-dashboard", { replace: true });
    }
  }, [hydrated, activeOperator, activeRole, navigate]);

  const checkedInCount = visitors.filter((visitor) => visitor.status === "Checked In").length;
  const arrivalConfirmedCount = visitors.filter((visitor) => visitor.status === "Arrival Confirmed").length;
  const checkedOutCount = visitors.filter((visitor) => visitor.status === "Checked Out").length;
  const cards = [
    { label: "Checked In", value: checkedInCount, color: "text-blue-700", helper: "Waiting for host confirmation" },
    { label: "Arrival Confirmed", value: arrivalConfirmedCount, color: "text-emerald-700", helper: "Visitor arrival verified" },
    { label: "Checked Out", value: checkedOutCount, color: "text-slate-700", helper: "Visits completed" },
  ];

  return (
    <SecurityConsole activeTab="dashboard">
      <div className="mb-6">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-blue-700">Main Gate / Security</p>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Security Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Monitor visitor movement and manage campus entry.</p>
        
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-sm font-medium text-slate-500">{card.label}</p>
            <p className={`mt-2 text-3xl font-bold ${card.color}`}>{card.value}</p>
            <p className="mt-1 text-xs text-slate-400">{card.helper}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-semibold text-slate-900">Visitors activity</h2><p className="mt-0.5 text-xs text-slate-500">Review arrivals and check visitors out when they leave.</p></div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{visitors.length} total records</span>
      </div>
      <ArrivalsTable
        title="Campus Visitor Log"
        rows={visitors}
        onCheckOut={checkOutVisitor}
        paginated
      />
    </SecurityConsole>
  );
}