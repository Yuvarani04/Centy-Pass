export type VisitorStatus =
  | "Checked In"
  | "Arrival Confirmed"
  | "Checked Out";

export interface VisitorRecord {
  ref: string;
  qrToken: string;
  initials: string;
  name: string;
  mobile: string;
  email: string;
  organization: string;
  host: string;
  purpose: string;
  duration: string;
  notes: string;
  date: string;
  reg: string;
  arrival: string;
  checkout: string;
  status: VisitorStatus;
  confirmedBy?: string;
  photoDataUrl?: string;
  registeredBy: "Self" | "Security";
}

export interface EmployeeRecord {
  id: string;
  initials: string;
  name: string;
  email: string;
  role: string;
  status: "Active" | "On Leave";
}

export interface SecurityUserRecord {
  id: number;
  username: string;
  name: string;
  mobile: string;
  gate: string;
  shift: string;
  status: "Active" | "Inactive";
  createdAt: string;
  updatedAt: string;
}

export interface SystemSettings {
  institutionName: string;
  passPrefix: string;
  defaultDuration: string;
  autoCheckout: string;
  requirePhoto: "Required" | "Optional";
  notifyHost: "Enabled" | "Disabled";
}

const today = new Date();
export const TODAY_LABEL = `${today.getDate()} ${today.toLocaleDateString("en-US", {
  month: "short",
})} ${today.getFullYear()}`;

export const initialSettings: SystemSettings = {
  institutionName: "Takshashila University",
  passPrefix: "TU-",
  defaultDuration: "1 hour",
  autoCheckout: "18:00",
  requirePhoto: "Required",
  notifyHost: "Enabled",
};

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "VP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatCurrentTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}
