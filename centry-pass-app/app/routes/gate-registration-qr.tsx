import { useEffect, useState } from "react";
import type { Route } from "./+types/gate-registration-qr";
import { QrCode } from "../components/qr-code";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Gate Registration QR - Centry Pass" },
    {
      name: "description",
      content: "Visitor registration QR display for the gate entrance.",
    },
  ];
}

const loopbackHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);

function usableHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (loopbackHosts.has(url.hostname.toLowerCase())) return null;
    return url;
  } catch {
    return null;
  }
}

function registrationUrl(): { url: string; error: string } {
  if (typeof window === "undefined") {
    return { url: "", error: "QR address will be available in the browser." };
  }

  const browserUrl = usableHttpUrl(window.location.origin);
  if (browserUrl) {
    return { url: new URL("/", browserUrl).toString(), error: "" };
  }

  const configuredUrl = usableHttpUrl(
    (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.trim() ?? ""
  );
  if (configuredUrl) {
    return { url: new URL("/", configuredUrl).toString(), error: "" };
  }

  return {
    url: "",
    error:
      "Open this page using the frontend's network address (not localhost) to generate the registration QR.",
  };
}

export default function GateRegistrationQr() {
  const [qrUrl, setQrUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const resolved = registrationUrl();
    setQrUrl(resolved.url);
    setError(resolved.error);
  }, []);

  return (
    <main className="min-h-screen w-full overflow-hidden bg-[#081a38] text-white">
      <div className="relative flex min-h-screen flex-col items-center justify-between px-5 py-5 sm:px-10 sm:py-7">
        <div className="absolute left-[-12rem] top-[-14rem] h-[30rem] w-[30rem] rounded-full bg-[#2563eb]/20 blur-3xl" />
        <div className="absolute bottom-[-16rem] right-[-14rem] h-[34rem] w-[34rem] rounded-full bg-[#38bdf8]/15 blur-3xl" />

        <header className="relative z-10 flex items-center gap-3 self-start">
          <img
            src="/logo.png"
            alt="Centry Pass"
            className="h-12 w-12 rounded-xl bg-white object-contain p-1.5 sm:h-14 sm:w-14"
          />
          <div>
            <p className="text-lg font-bold leading-tight sm:text-xl">Centry Pass</p>
            <p className="text-xs font-medium tracking-[0.18em] text-[#93c5fd]">
              VISITOR MANAGEMENT
            </p>
          </div>
        </header>

        <section className="relative z-10 flex w-full max-w-5xl flex-1 flex-col items-center justify-center py-5 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.32em] text-[#93c5fd] sm:text-sm">
            Visitor Check-In
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Welcome to Our Campus!
          </h1>
          <p className="mt-3 text-base text-[#cbd5e1] sm:text-xl">
            Scan the QR Code to Register Your Visit
          </p>

          <div className="mt-5 rounded-[2rem] bg-white p-3 shadow-[0_24px_80px_rgba(15,23,42,0.45)] sm:mt-7 sm:p-5">
            {qrUrl ? (
              <div className="w-[min(56vh,64vw,430px)] max-w-full rounded-2xl bg-white p-2">
                <QrCode
                  value={qrUrl}
                  size={430}
                  label="QR code for visitor registration"
                  className="h-auto w-full"
                />
              </div>
            ) : (
              <div className="flex h-[min(56vh,64vw,430px)] w-[min(56vh,64vw,430px)] max-w-full items-center justify-center px-8 text-center">
                <p className="text-sm font-medium text-[#334155]">
                  {error || "Preparing registration QR..."}
                </p>
              </div>
            )}
          </div>

          {qrUrl && (
            <div className="mt-4 rounded-full border border-[#60a5fa]/50 bg-[#1d4ed8]/30 px-6 py-2 text-sm font-bold tracking-[0.22em] text-white sm:text-base">
              SCAN TO REGISTER
            </div>
          )}
          {qrUrl && (
            <p className="mt-3 max-w-xl break-all text-xs text-[#94a3b8]">
              {qrUrl}
            </p>
          )}
        </section>

        <footer className="relative z-10 text-center text-sm font-medium text-[#bfdbfe] sm:text-base">
          Secure &amp; Easy Visitor Registration
        </footer>
      </div>
    </main>
  );
}
