import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useCentryStore } from "../context/centry-store";

interface SecurityConsoleProps {
  activeTab: "dashboard" | "visitors";
  children: ReactNode;
}

function formatSecurityDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function SecurityConsole({ activeTab, children }: SecurityConsoleProps) {
  const { activeOperator, settings } = useCentryStore();
  const [todayLabel, setTodayLabel] = useState(() =>
    formatSecurityDate(new Date()),
  );

  const navClass = (tab: SecurityConsoleProps["activeTab"]) =>
    `px-3 py-1.5 rounded-md text-sm font-medium ${
      activeTab === tab
        ? "bg-[#1d4ed8] text-white"
        : "text-[#334155] hover:bg-[#f1f5f9]"
    }`;

  useEffect(() => {
    let timeout: number;
    const updateDateAtMidnight = () => {
      const now = new Date();
      setTodayLabel(formatSecurityDate(now));
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      timeout = window.setTimeout(
        updateDateAtMidnight,
        nextMidnight.getTime() - now.getTime(),
      );
    };

    updateDateAtMidnight();
    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-[#0f172a] flex flex-col">
      <header className="print:hidden bg-white border-b border-[#e2e8f0] px-3 sm:px-6 py-3">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              to="/security-dashboard"
              aria-label="Centry Pass"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#1d4ed8] text-base font-semibold text-white"
            >
              C
            </Link>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                <Link
                  to="/security-dashboard"
                  className="text-sm font-semibold text-[#0f172a] sm:text-base"
                >
                  Centry Pass
                </Link>
                <span aria-hidden="true" className="text-[#94a3b8]">|</span>
                <span className="text-[11px] font-medium text-[#334155] sm:text-sm">
                  Security console
                </span>
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[10px] text-[#64748b] sm:text-xs">
                <span className="wrap-break-word">{settings.institutionName}</span>
                <span aria-hidden="true" className="text-[#94a3b8]">·</span>
                <time className="shrink-0" suppressHydrationWarning>{todayLabel}</time>
              </div>
            </div>

            <Link
              to="/sign-in"
              className="ml-auto shrink-0 rounded-md px-2 py-1.5 text-sm font-medium text-[#dc2626] hover:bg-[#fef2f2] lg:hidden"
            >
              Logout
            </Link>
          </div>

          <nav className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            <Link to="/security-dashboard" className={navClass("dashboard")}>
              Dashboard
            </Link>
            <Link to="/security-visitors" className={navClass("visitors")}>
              Visitors
            </Link>
            <Link
              to="/sign-in"
              className="hidden rounded-md px-3 py-1.5 text-sm font-medium text-[#dc2626] hover:bg-[#fef2f2] lg:inline-flex"
            >
              Logout
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-6 sm:py-6">
        {children}
      </main>

      <footer className="print:hidden bg-white border-t border-[#e2e8f0] px-4 sm:px-6 py-2.5 text-xs text-[#64748b]">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <span className="wrap-break-word">
            Signed in as Security · User: {activeOperator || "Not signed in"} 
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/" className="hover:text-[#1d4ed8]">
              Visitor Self-Registration
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
