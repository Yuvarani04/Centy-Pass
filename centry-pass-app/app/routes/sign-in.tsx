import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/sign-in";
import { FormInput } from "../components/form-fields";
import { useCentryStore } from "../context/centry-store";
import { getApiBaseUrl } from "../utils/api";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Security & Admin Sign In - Centry Pass" },
    {
      name: "description",
      content: "Sign in to the Centry Pass security or admin console.",
    },
  ];
}

export default function SignIn() {
  const navigate = useNavigate();
  const { setActiveOperator } = useCentryStore();
  const [signInType] = useState<"security" | "admin">("security");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/sign-in`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: cleanUser,
          password: password.trim(),
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        if (typeof data.token !== "string" || !data.token) {
          setError("Sign-in succeeded without an authentication token.");
          return;
        }
        try {
          window.sessionStorage.setItem("centry_pass_bearer_v1", data.token);
        } catch {
          setError("Unable to store this tab's sign-in session.");
          return;
        }
        const serverRole = String(data.role || "").toLowerCase();
        const role: "admin" | "security" | "employee" =
          serverRole === "admin" ||
          serverRole === "security" ||
          serverRole === "employee"
            ? serverRole
            : "security";
        setActiveOperator(data.name || data.username, role);
        navigate(
          role === "admin"
            ? "/admin-dashboard"
            : role === "security"
              ? "/security-dashboard"
              : "/"
        );
      } else {
        setError(
          data.code === "inactive_account"
            ? "This account is inactive. Contact an administrator."
            : data.code === "invalid_credentials"
              ? "Invalid username or password."
              : data.message || "Unable to sign in."
        );
      }
    } catch {
      setError("An error occurred. Please try again.");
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
            {"Centry Pass - User Sign In"}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {signInType === "admin"
              ? "Sign in to manage the visitor system."
              : "Sign in to manage gate arrivals, passes, and check-outs."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            id="username"
            label="Username"
            type="text"
            placeholder="Enter you Username"
            value={username}
            required
            autoComplete="username"
            onChange={(val) => {
              setUsername(val);
              setError("");
            }}
          />

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-[#1e293b] mb-1"
            >
              Password<span className="text-[#dc2626] ml-0.5">*</span>
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                required
                autoComplete="current-password"
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                className="w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 pr-10 text-sm text-[#0f172a] placeholder-[#94a3b8] focus:border-[#1d4ed8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748b] hover:text-[#0f172a] focus:outline-none"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  {showPassword ? (
                    <>
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                      <path d="M9.9 5.2A10.7 10.7 0 0112 5c5 0 8.3 4.5 9 7-.3 1.1-1.1 2.4-2.2 3.5" />
                      <path d="M6.2 6.2C3.9 7.6 2.4 10 2 12c.7 2.5 4 7 10 7a10 10 0 004.1-.9" />
                    </>
                  ) : (
                    <>
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#dc2626]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-md bg-[#1d4ed8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1e40af] focus:outline-none cursor-pointer disabled:opacity-60"
          >
            {submitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-3 text-center text-xs text-[#64748b]">
          Forgot password? Contact your administrator.
        </p>
      </main>
    </div>
  );
}