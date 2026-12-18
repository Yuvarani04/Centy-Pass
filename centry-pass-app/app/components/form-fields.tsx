import { useState, type ChangeEvent } from "react";

const labelClass = "block text-sm font-medium text-[#1e293b] mb-1";
const fieldClass =
  "w-full rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] placeholder-[#94a3b8] focus:border-[#1d4ed8] focus:outline-none";

interface FormInputProps {
  id: string;
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  required?: boolean;
  error?: string;
  list?: string;
  autoComplete?: string;
  revealable?: boolean;
  onChange: (value: string) => void;
}

export function FormInput({
  id,
  label,
  type = "text",
  placeholder,
  value,
  required,
  error,
  list,
  autoComplete,
  revealable = false,
  onChange,
}: FormInputProps) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && <span className="text-[#dc2626] ml-0.5">*</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={revealable && revealed ? "text" : type}
          placeholder={placeholder}
          value={value}
          required={required}
          list={list}
          autoComplete={autoComplete}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          className={`${fieldClass} ${revealable ? "pr-10" : ""} ${error ? "border-[#dc2626]" : ""}`}
        />
        {revealable && (
          <button
            type="button"
            onClick={() => setRevealed((visible) => !visible)}
            aria-label={revealed ? "Hide value" : "Show value"}
            aria-pressed={revealed}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748b] hover:text-[#0f172a] focus:outline-none"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              {revealed ? (
                <>
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.6a2 2 0 002.8 2.8" />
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
        )}
      </div>
      {error && <p className="mt-1 text-xs text-[#dc2626]">{error}</p>}
    </div>
  );
}

interface FormSelectProps {
  id: string;
  label: string;
  value: string;
  options: string[];
  required?: boolean;
  error?: string;
  onChange: (value: string) => void;
}

export function FormSelect({
  id,
  label,
  value,
  options,
  required,
  error,
  onChange,
}: FormSelectProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && <span className="text-[#dc2626] ml-0.5">*</span>}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        required={required}
        onChange={(e: ChangeEvent<HTMLSelectElement>) =>
          onChange(e.target.value)
        }
        className={`${fieldClass} ${error ? "border-[#dc2626]" : ""}`}
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-[#dc2626]">{error}</p>}
    </div>
  );
}

interface FormTextareaProps {
  id: string;
  label: string;
  rows?: number;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
}

export function FormTextarea({
  id,
  label,
  rows = 3,
  placeholder,
  value,
  onChange,
}: FormTextareaProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        name={id}
        rows={rows}
        placeholder={placeholder}
        value={value}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
          onChange(e.target.value)
        }
        className={fieldClass}
      />
    </div>
  );
}
