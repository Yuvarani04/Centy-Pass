import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/home";
import { useCentryStore } from "../context/centry-store";
import { getApiBaseUrl } from "../utils/api";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Visitor Registration - Takshashila University" },
    {
      name: "description",
      content: "Visitor check-in registration for Takshashila University.",
    },
  ];
}

export default function Home() {
  const navigate = useNavigate();
  const { hydrated, refreshVisitors } = useCentryStore();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [personToMeet, setPersonToMeet] = useState("");
  const [purpose, setPurpose] = useState("Parent Visit");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (mobile.length !== 10) {
      setError("Mobile number must be exactly 10 digits.");
      return;
    }
    if (!personToMeet.trim()) {
      setError("Please enter the name of the person to meet.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/visitors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          mobile,
          email: "",
          organization: "Independent Visitor",
          host: personToMeet.trim(),
          purpose,
          duration: "",
          notes: "",
          registeredBy: "Self",
          markArrivedImmediately: true,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success || !data.visitor) {
        setError(data.message || "Unable to complete registration.");
        return;
      }

      const created = data.visitor;
      if (
        typeof created.qrToken !== "string" ||
        typeof created.ref !== "string" ||
        !created.qrToken ||
        !created.ref
      ) {
        setError("Registration succeeded, but the visitor pass details are missing.");
        return;
      }

      navigate(
        `/registration-success?token=${encodeURIComponent(
          created.qrToken
        )}&ref=${encodeURIComponent(created.ref)}`
      );
      void refreshVisitors();
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-[#0f172a] flex items-center justify-center px-4 py-8">
      <main className="max-w-md w-full bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src="/logo.png"
            alt="Takshashila University"
            className="h-14 w-auto object-contain mb-4"
          />
          <h1 className="text-xl font-bold text-[#0f172a]">
            Visitor Registration
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Enter your details below to check in at the campus gate.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="visitorName"
              className="block text-sm font-medium text-[#334155] mb-1.5"
            >
              Full Name
            </label>
            <input
              id="visitorName"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] focus:border-[#1d4ed8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="visitorMobile"
              className="block text-sm font-medium text-[#334155] mb-1.5"
            >
              Mobile Number
            </label>
            <input
              id="visitorMobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Enter 10-digit mobile number"
              value={mobile}
              onChange={(e) =>
                setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              className="w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] focus:border-[#1d4ed8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="personToMeet"
              className="block text-sm font-medium text-[#334155] mb-1.5"
            >
              Person to Meet
            </label>
            <input
              id="personToMeet"
              type="text"
              placeholder="Enter faculty or staff name"
              value={personToMeet}
              onChange={(e) => setPersonToMeet(e.target.value)}
              className="w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] focus:border-[#1d4ed8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="visitPurpose"
              className="block text-sm font-medium text-[#334155] mb-1.5"
            >
              Purpose of Visit
            </label>
            <select
              id="visitPurpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] focus:border-[#1d4ed8] focus:outline-none"
            >
              <option value="Parent Visit">Parent Visit</option>
              <option value="Admission Enquiry">Admission Enquiry</option>
              <option value="Official Meeting">Official Meeting</option>
              <option value="Guest Lecture">Guest Lecture</option>
              <option value="Vendor / Delivery">Vendor / Delivery</option>
            </select>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#dc2626]">{error}</p>
          )}

          <button
            type="submit"
            disabled={!hydrated || submitting}
            className="w-full rounded-md bg-[#1d4ed8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1e40af] disabled:opacity-60 cursor-pointer"
          >
            {!hydrated
              ? "Loading..."
              : submitting
              ? "Registering..."
              : "Complete Registration"}
          </button>
        </form>
      </main>
    </div>
  );
}