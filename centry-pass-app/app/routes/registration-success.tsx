import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/registration-success";
import { QrCode } from "../components/qr-code";
import { useCentryStore } from "../context/centry-store";
import type { VisitorRecord } from "../data/arrivals";
import { getApiBaseUrl, getConfirmArrivalUrl } from "../utils/api";
import { generateQrMatrix } from "../utils/qr";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Registration Confirmed - Takshashila University" },
    {
      name: "description",
      content: "Visitor pass and QR code for Takshashila University.",
    },
  ];
}

export default function RegistrationSuccess() {
  const [searchParams] = useSearchParams();
  const ref = searchParams.get("ref");
  const token = searchParams.get("token");
  const { visitors } = useCentryStore();
  const cachedVisitor =
    visitors.find(
      (item) =>
        (token && item.qrToken === token) ||
        (ref && item.ref.toLowerCase() === ref.toLowerCase())
    ) ?? null;

  const [fetchedVisitor, setFetchedVisitor] = useState<VisitorRecord | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const visitor = fetchedVisitor ?? cachedVisitor;

  useEffect(() => {
    let active = true;
    async function loadVisitor() {
      if (!token && !ref) {
        setLoading(false);
        return;
      }
      try {
        const query = token
          ? `token=${encodeURIComponent(token)}`
          : `ref=${encodeURIComponent(ref || "")}`;
        const res = await fetch(`${getApiBaseUrl()}/api/visitors/lookup?${query}`);
        const data = await res.json();
        if (active && res.ok && data.success && data.visitor) {
          setFetchedVisitor(data.visitor);
        }
      } catch {
        // Fallback to cachedVisitor if available
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadVisitor();
    return () => {
      active = false;
    };
  }, [token, ref]);

  const confirmUrl = visitor ? getConfirmArrivalUrl(visitor) : null;

  async function handleSaveToPhone() {
    if (!visitor || !confirmUrl || downloading) return;
    setDownloading(true);
    setSavedNotice(false);

    try {
      const canvas = document.createElement("canvas");
      canvas.width = 660;
      canvas.height = 420;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 660, 420);

      ctx.fillStyle = "#1e3a8a";
      ctx.fillRect(0, 0, 660, 72);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("TAKSHASHILA UNIVERSITY - VISITOR PASS", 28, 44);

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(visitor.name, 28, 125);

      ctx.font = "18px sans-serif";
      ctx.fillStyle = "#334155";
      ctx.fillText(`Pass ID: ${visitor.ref}`, 28, 165);
      ctx.fillText(`Token: ${visitor.qrToken}`, 28, 195);
      ctx.fillText(`Mobile: ${visitor.mobile}`, 28, 225);
      ctx.fillText(`Person to Meet: ${visitor.host}`, 28, 255);
      ctx.fillText(`Purpose: ${visitor.purpose}`, 28, 285);

      ctx.fillStyle = "#15803d";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(`Status: ${visitor.status}`, 28, 330);

      const qrMatrix = generateQrMatrix(confirmUrl);
      const quietZone = 4;
      const moduleCount = qrMatrix.length + quietZone * 2;
      const moduleSize = Math.floor(180 / moduleCount);
      const qrSize = moduleSize * moduleCount;
      const qrX = 438 + Math.floor((180 - qrSize) / 2);
      const qrY = 113 + Math.floor((180 - qrSize) / 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(430, 105, 196, 196);
      ctx.fillStyle = "#0f172a";
      qrMatrix.forEach((row, rowIndex) => {
        row.forEach((isDark, columnIndex) => {
          if (!isDark) return;
          ctx.fillRect(
            qrX + (columnIndex + quietZone) * moduleSize,
            qrY + (rowIndex + quietZone) * moduleSize,
            moduleSize,
            moduleSize
          );
        });
      });
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.strokeRect(430, 105, 196, 196);

      ctx.fillStyle = "#475569";
      ctx.font = "14px sans-serif";
      ctx.fillText("Scan to Confirm Arrival", 452, 322);

      const link = document.createElement("a");
      link.download = `${visitor.ref}-visitor-pass.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      setSavedNotice(true);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-[#0f172a] flex items-center justify-center px-4 py-8">
      <main className="max-w-md w-full bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 text-center shadow-xs">
        <div className="flex flex-col items-center mb-4">
          <img
            src="/logo.png"
            alt="Takshashila University"
            className="h-12 w-auto object-contain mb-3"
          />
          <span className="inline-flex items-center rounded-full bg-[#dbeafe] px-3 py-1 text-xs font-medium text-[#1d4ed8]">
            Visitor Pass Ready
          </span>
        </div>

        <h1 className="text-xl font-bold text-[#0f172a]">
          Registration Successful
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Ask the person you are meeting to scan this QR code to confirm your
          arrival.
        </p>

        {confirmUrl && visitor ? (
          <div className="mt-5 inline-flex flex-col items-center rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <QrCode
              value={confirmUrl}
              size={160}
              label="Scan to open host arrival confirmation"
            />
            <span className="mt-1.5 text-xs font-semibold text-[#334155]">
              {visitor.ref}
            </span>
            <span className="mt-0.5 text-[11px] font-mono text-[#64748b]">
              Token: {visitor.qrToken}
            </span>
            <span className="mt-1 text-xs text-[#64748b]">
              Host: scan to confirm arrival
            </span>
          </div>
        ) : (
          <p className="mt-5 text-sm text-[#64748b]">
            {loading
              ? "Preparing your visitor pass..."
              : "Visitor pass details could not be loaded."}
          </p>
        )}

        {visitor && (
          <div className="mt-5 space-y-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3 text-left text-sm sm:p-4">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
              <span className="text-[#64748b]">Visitor Name</span>
              <span className="wrap-break-word text-right font-medium text-[#0f172a]">{visitor.name}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
              <span className="text-[#64748b]">Mobile</span>
              <span className="wrap-break-word text-right font-medium text-[#0f172a]">
                {visitor.mobile}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
              <span className="text-[#64748b]">Person to Meet</span>
              <span className="wrap-break-word text-right font-medium text-[#0f172a]">{visitor.host}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
              <span className="text-[#64748b]">Status</span>
              <span className="wrap-break-word text-right font-semibold text-[#1d4ed8]">
                {visitor.status}
              </span>
            </div>
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            disabled={!visitor || !confirmUrl || downloading}
            onClick={handleSaveToPhone}
            className="w-full rounded-md bg-[#1d4ed8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1e40af] disabled:opacity-60 cursor-pointer"
          >
            {downloading ? "Preparing Pass..." : "Save to Phone"}
          </button>
          {savedNotice && (
            <p className="text-xs font-medium text-[#15803d]">
              Pass saved to your phone downloads.
            </p>
          )}
          <Link
            to="/"
            className="block w-full rounded-md border border-[#cbd5e1] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#f8fafc]"
          >
            Register Another Visitor
          </Link>
        </div>
      </main>
    </div>
  );
}