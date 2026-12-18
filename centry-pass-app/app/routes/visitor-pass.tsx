import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/visitor-pass";
import { VisitorPassCard } from "../components/visitor-pass-card";
import { useCentryStore } from "../context/centry-store";
import type { VisitorRecord } from "../data/arrivals";
import { getApiBaseUrl } from "../utils/api";
import {
  buildPassQrPayload,
  downloadVisitorPassPng,
} from "../utils/qr";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Visitor Pass - Centry Pass" },
    {
      name: "description",
      content: "Printable and downloadable visitor pass preview.",
    },
  ];
}

export default function VisitorPass() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { visitors, getVisitorByRef, settings } = useCentryStore();
  const [downloadMsg, setDownloadMsg] = useState("");
  const [remoteVisitor, setRemoteVisitor] = useState<VisitorRecord | null>(null);

  const refParam = searchParams.get("ref");
  const tokenParam = searchParams.get("token");

  useEffect(() => {
    let active = true;
    async function loadFromApi() {
      if (!refParam && !tokenParam) return;
      try {
        const query = tokenParam
          ? `token=${encodeURIComponent(tokenParam)}`
          : `ref=${encodeURIComponent(refParam || "")}`;
        const res = await fetch(`${getApiBaseUrl()}/api/visitors/lookup?${query}`);
        const data = await res.json();
        if (active && res.ok && data.success && data.visitor) {
          setRemoteVisitor(data.visitor);
        }
      } catch {
        // Fallback to store visitor
      }
    }
    void loadFromApi();
    return () => {
      active = false;
    };
  }, [refParam, tokenParam]);

  const visitor = remoteVisitor ?? getVisitorByRef(refParam);

  async function handleDownloadPass() {
    if (!visitor) return;
    const qrPayload = buildPassQrPayload(visitor);
    await downloadVisitorPassPng({
      qrPayload,
      ref: visitor.ref,
      fullName: visitor.name,
      host: visitor.host,
      department: "",
      purpose: visitor.purpose,
      visitDate: `${visitor.date} · ${visitor.duration}`,
      institutionName: settings.institutionName,
      photoDataUrl: visitor.photoDataUrl,
    });
    setDownloadMsg(`Downloaded ${visitor.ref} pass PNG.`);
  }

  return (
    <main className="min-h-screen bg-[#f4f6f9] py-8 px-4 flex flex-col items-center">
      {visitor && (
        <div className="print:hidden mb-4 flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] bg-white px-3 py-3 sm:px-4 sm:py-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-[#475569]">
            <Link to="/" className="font-medium text-[#1d4ed8] hover:underline">
              ← Registration
            </Link>
            <span>/</span>
            <span>Visitor Pass Preview</span>
          </div>

          {visitors.length > 0 && (
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <label
                htmlFor="passSwitcher"
                className="text-xs font-medium text-[#475569]"
              >
                Switch Visitor:
              </label>
              <select
                id="passSwitcher"
                value={visitor.ref}
                onChange={(e) => {
                  setDownloadMsg("");
                  setRemoteVisitor(null);
                  navigate(`/visitor-pass?ref=${encodeURIComponent(e.target.value)}`);
                }}
                className="max-w-full rounded-md border border-[#cbd5e1] bg-white px-2.5 py-1 text-xs text-[#0f172a] focus:border-[#1d4ed8] focus:outline-none"
              >
                {visitors.map((v) => (
                  <option key={v.ref} value={v.ref}>
                    {v.ref} — {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <div className="flex w-full max-w-4xl flex-col items-center justify-center gap-4 md:flex-row md:items-stretch md:gap-6">
        <VisitorPassCard visitor={visitor} />

        <div className="print:hidden flex w-full max-w-90 flex-col justify-between gap-2 sm:gap-3 md:w-64">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 min-h-20 rounded-lg bg-[#1d4ed8] px-6 py-4 text-base font-semibold text-white hover:bg-[#1e40af] cursor-pointer"
          >
            Print Pass
          </button>

          <button
            type="button"
            onClick={handleDownloadPass}
            className="flex-1 min-h-20 rounded-lg bg-[#1e3a8a] px-6 py-4 text-base font-semibold text-white hover:bg-[#1e40af] cursor-pointer"
          >
            Save Pass to Phone
          </button>

          <Link
            to="/"
            className="flex-1 min-h-16 flex items-center justify-center rounded-lg bg-white border border-[#cbd5e1] px-6 py-3 text-sm font-semibold text-[#1d4ed8] hover:bg-[#f8fafc]"
          >
            Register Another
          </Link>

          <Link
            to="/security-dashboard"
            className="flex-1 min-h-16 flex items-center justify-center rounded-lg bg-white border border-[#cbd5e1] px-6 py-3 text-sm font-semibold text-[#1d4ed8] hover:bg-[#f8fafc]"
          >
            Done · Security Console
          </Link>

          {downloadMsg && (
            <p className="text-center text-xs font-medium text-[#15803d]">
              {downloadMsg}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}