import type { ReactNode } from "react";
import { Link } from "react-router";

interface PassCardProps {
  children: ReactNode;
  showNav?: boolean;
}

export function PassCard({ children, showNav = true }: PassCardProps) {
  return (
    <main className="min-h-screen bg-[#f4f6f9] py-8 px-4 flex flex-col items-center">
      {showNav && (
        <nav
          aria-label="Portal navigation"
          className="print:hidden mb-3 flex w-full max-w-130 flex-wrap items-center justify-between gap-2 text-xs text-[#475569]"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Link to="/" className="hover:text-[#1d4ed8] font-medium">
              Register Visit
            </Link>
            <Link to="/confirm-arrival" className="hover:text-[#1d4ed8] font-medium">
              Check-In
            </Link>
            <Link to="/visitor-pass" className="hover:text-[#1d4ed8] font-medium">
              Pass Preview
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Link to="/sign-in" className="hover:text-[#1d4ed8] font-medium">
              Staff Sign In
            </Link>
          </div>
        </nav>
      )}

      <div className="w-full max-w-130 rounded-lg border border-[#e2e8f0] bg-white p-4 shadow-xs sm:p-8 print:border-0 print:shadow-none">
        <div className="flex items-center justify-between gap-2.5 mb-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#1d4ed8] text-white font-semibold text-base">
              C
            </span>
            <span className="text-lg font-semibold text-[#0f172a]">
              Centry Pass
            </span>
          </Link>
        </div>
        {children}
      </div>
    </main>
  );
}
