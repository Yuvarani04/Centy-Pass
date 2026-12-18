import type { ReactNode } from "react";
import { Link } from "react-router";
import { useCentryStore } from "../context/centry-store";

interface AdminConsoleProps {
  activeNav: "dashboard" | "visitors" | "employees" | "security-users" | "reports";
  children: ReactNode;
}

const navItems = [
  { key: "dashboard", label: "Dashboard", to: "/admin-dashboard", icon: "▦" },
  { key: "visitors", label: "Visitors", to: "/admin-visitors", icon: "♙" },
  { key: "employees", label: "Employees", to: "/admin-employees", icon: "♧" },
  { key: "security-users", label: "Security Users", to: "/admin-security-users", icon: "◈" },
  { key: "reports", label: "Reports", to: "/admin-reports", icon: "▤" },
] as const;

export function AdminConsole({ activeNav, children }: AdminConsoleProps) {
  const { settings, activeOperator, activeRole} = useCentryStore();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="print:hidden w-full md:fixed md:inset-y-0 md:left-0 md:z-20 md:flex md:w-64 md:flex-col bg-slate-950 text-white">
        <div className="flex min-w-0 items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-5 sm:py-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 text-lg font-bold shadow-lg shadow-blue-950/40">C</span>
          <div className="min-w-0">
            <p className="font-semibold tracking-wide">Centry Pass</p>
            <p className="truncate text-xs text-slate-400">{settings.institutionName}</p>
            <p className="mt-1 text-xs text-slate-500">
            Role: <span className="font-semibold text-slate-700">Admin</span>
            {" · "}
            User: <span className="font-semibold text-slate-700">{activeOperator}</span>
          </p>
          </div>
          <div className="ml-auto flex items-center md:hidden">
            <Link
              to="/sign-in"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs text-rose-300 hover:bg-rose-500/10"
            >
              Logout
            </Link>
          </div>
        </div>
        <div className="px-4 pb-2 pt-4 text-[10px] font-bold uppercase tracking-[.18em] text-slate-500 sm:px-5 sm:pt-6">Workspace</div>
        <nav className="grid grid-cols-2 gap-1 px-3 pb-3 sm:grid-cols-3 md:block md:pb-4">
          {navItems.map((item) => (
            <Link key={item.key} to={item.to} className={`mb-0 flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-2.5 py-2.5 text-xs font-medium transition sm:gap-3 sm:px-3 sm:text-sm md:mb-1 md:py-3 ${activeNav === item.key ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
              <span className="w-5 text-center text-base" aria-hidden="true">{item.icon}</span>
              {item.label}
              {activeNav === item.key && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden space-y-1 border-t border-white/10 p-4 md:block">
          <p className="px-3 pb-2 text-xs text-slate-500">Signed in as Admin</p>
          <Link to="/sign-in" className="block rounded-lg px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10">Log out</Link>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-3 sm:p-6 lg:p-8 md:ml-64">
        <div className="mx-auto w-full max-w-375">{children}</div>
      </main>
    </div>
  );
}
