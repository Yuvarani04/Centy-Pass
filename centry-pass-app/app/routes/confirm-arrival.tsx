import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import type { Route } from "./+types/confirm-arrival";
import type { VisitorRecord } from "../data/arrivals";
import { getApiBaseUrl } from "../utils/api";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Confirm Arrival - Takshashila University" },
    {
      name: "description",
      content:
        "Host or alternate staff PIN verification to confirm visitor arrival.",
    },
  ];
}

export default function ConfirmArrival() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const ref = searchParams.get("ref");

  const [visitor, setVisitor] = useState<VisitorRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isAlternateStaff, setIsAlternateStaff] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchVisitor() {
      if (!token && !ref) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError("");

      try {
        const params = new URLSearchParams();
        if (token) params.set("token", token);
        if (ref) params.set("ref", ref);

        const res = await fetch(
          `${getApiBaseUrl()}/api/visitors/lookup?${params.toString()}`
        );
        const data = await res.json();

        if (!active) return;

        if (res.ok && data.success && data.visitor) {
          setVisitor(data.visitor);
        } else {
          setVisitor(null);
          setLoadError(data.message || "Visitor pass not found.");
        }
      } catch {
        if (active) {
          setLoadError("Unable to reach server to verify this QR pass.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchVisitor();

    return () => {
      active = false;
    };
  }, [token, ref]);

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!visitor || visitor.confirmedBy) return;

    if (isAlternateStaff && !employeeId.trim()) {
      setError("Please enter your Employee / Staff ID.");
      return;
    }
    if (!/^\d{4}$/.test(pin.trim())) {
      setError("Please enter a valid 4-digit PIN.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/visitors/confirm-arrival`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: visitor.qrToken,
          ref: visitor.ref,
          pin: pin.trim(),
          isAlternateStaff,
          employeeId: employeeId.trim().toUpperCase(),
        }),
      });

      const data = await res.json();

      if (res.ok && data.success && data.visitor) {
        setVisitor(data.visitor);
        setPin("");
      } else {
        setError(data.message || "Invalid PIN. Arrival could not be confirmed.");
      }
    } catch {
      setError("Network error while confirming arrival. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const isConfirmed = Boolean(visitor?.confirmedBy);

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-[#0f172a] flex items-center justify-center px-4 py-8">
      <main className="max-w-md w-full bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col items-center text-center mb-5">
          <img
            src="/logo.png"
            alt="Takshashila University"
            className="h-12 w-auto object-contain mb-3"
          />
          <h1 className="text-xl font-bold text-[#0f172a]">Confirm Arrival</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Review the scanned visitor pass and confirm arrival with your host
            PIN. Use alternate staff verification if the host is unavailable.
          </p>
        </div>

        {loading ? (
          <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-4 text-center text-xs text-[#64748b]">
            Loading visitor pass details...
          </div>
        ) : visitor ? (
          <div className="space-y-2.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3 text-sm sm:p-4">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
              <span className="text-[#64748b]">Pass ID</span>
              <span className="wrap-break-word text-right font-semibold text-[#0f172a]">{visitor.ref}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
              <span className="text-[#64748b]">Visitor Name</span>
              <span className="wrap-break-word text-right font-semibold text-[#0f172a]">{visitor.name}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
              <span className="text-[#64748b]">Mobile</span>
              <span className="wrap-break-word text-right font-medium text-[#0f172a]">
                {visitor.mobile}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-[#e2e8f0] pt-2">
              <span className="text-[#64748b]">Person to Meet</span>
              <span className="wrap-break-word text-right font-semibold text-[#1d4ed8]">{visitor.host}</span>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-center text-sm text-[#b91c1c]"
          >
            {loadError ||
              "This visitor pass could not be found. Scan a current visitor QR code to continue."}
          </div>
        )}

        {isConfirmed ? (
          <div className="mt-6 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-center">
            <p className="text-base font-bold text-[#15803d]">
              Arrival Confirmed
            </p>
            <p className="mt-1 text-xs text-[#166534]">
              Verified by {visitor?.confirmedBy}. Updated on Security
              Dashboard.
            </p>
          </div>
        ) : visitor ? (
          <form onSubmit={handleConfirm} className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2">
              <span className="text-xs font-medium text-[#334155]">
                {isAlternateStaff
                  ? "Verifying as Alternate Staff"
                  : "Host on leave or unavailable?"}
              </span>
              <button
                type="button"
                className="min-h-11 text-left text-xs font-semibold text-[#1d4ed8] hover:underline cursor-pointer"
                onClick={() => {
                  setIsAlternateStaff(!isAlternateStaff);
                  setError("");
                  setPin("");
                }}
              >
                {isAlternateStaff
                  ? "Use Primary Host PIN"
                  : "Verify with Staff ID"}
              </button>
            </div>

            {isAlternateStaff && (
              <div>
                <label
                  htmlFor="employeeId"
                  className="block text-sm font-medium text-[#334155] mb-1.5"
                >
                  Employee / Staff ID
                </label>
                <input
                  id="employeeId"
                  type="text"
                  placeholder="e.g., STF-104"
                  value={employeeId}
                  onChange={(e) => {
                    setEmployeeId(e.target.value);
                    setError("");
                  }}
                  className="w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] uppercase focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="hostPin"
                className="block text-sm font-medium text-[#334155] mb-1.5"
              >
                {isAlternateStaff ? "Staff Verification PIN" : "Host PIN"}
              </label>
              <input
                id="hostPin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="Enter 4-digit PIN"
                value={pin}
                onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                  setError("");
                }}
                className="w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] tracking-widest focus:border-[#1d4ed8] focus:outline-none"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-[#dc2626]">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#1d4ed8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1e40af] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Verifying PIN..." : "Confirm Arrival"}
            </button>
          </form>
        ) : null}
      </main>
    </div>
  );
}