import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  TODAY_LABEL,
  computeInitials,
  formatCurrentTime,
  initialSettings,
  type EmployeeRecord,
  type SecurityUserRecord,
  type SystemSettings,
  type VisitorRecord,
  type VisitorStatus,
} from "../data/arrivals";
import { authenticatedFetch, getApiBaseUrl } from "../utils/api";

const STORAGE_KEY = "centry_pass_state_v3";
const AUTH_SESSION_KEY = "centry_pass_auth_v1";
const LEGACY_STATE_KEY = "centry_pass_state_v2";
const PREVIOUS_STATE_KEY = "centry_pass_state_v1";
const LEGACY_VISITORS_KEY = "centry_pass_visitors_v1";
const BEARER_KEY = "centry_pass_bearer_v1";

export interface RegisterVisitorInput {
  name: string;
  mobile: string;
  email: string;
  organization: string;
  host: string;
  purpose: string;
  duration: string;
  notes: string;
  photoDataUrl?: string;
  registeredBy: "Self" | "Security";
  markArrivedImmediately?: boolean;
}

export interface AddEmployeeInput {
  employeeId: string;
  name: string;
  email: string;
  pin: string;
}

export interface UpdateEmployeeInput {
  employeeId: string;
  name: string;
  email: string;
  role: string;
  pin?: string;
}

export interface AddSecurityUserInput {
  username: string;
  name: string;
  mobile: string;
  gate: string;
  shift: string;
  password: string;
}

export interface UpdateSecurityUserInput extends Omit<AddSecurityUserInput, "password"> {
  password?: string;
}

interface PersistedState {
  visitors: VisitorRecord[];
  employees: EmployeeRecord[];
  securityUsers: SecurityUserRecord[];
  settings: SystemSettings;
  activeOperator: string;
  activeRole: "admin" | "security" | "employee" | "";
  nextSequence: number;
}

interface CentryStoreValue extends PersistedState {
  hydrated: boolean;
  refreshVisitors: () => Promise<void>;
  refreshEmployees: () => Promise<void>;
  refreshSecurityUsers: () => Promise<void>;
  registerVisitor: (input: RegisterVisitorInput) => VisitorRecord;
  confirmArrival: (ref: string, confirmedBy?: string) => VisitorRecord | null;
  checkOutVisitor: (ref: string) => void;
  updateVisitorStatus: (ref: string, status: VisitorStatus) => void;
  getVisitorByRef: (ref: string | null) => VisitorRecord | undefined;
  addEmployee: (employee: AddEmployeeInput) => Promise<void>;
  updateEmployee: (
    id: string,
    employee: UpdateEmployeeInput
  ) => Promise<void>;
  toggleEmployeeStatus: (
    id: string,
    status: EmployeeRecord["status"]
  ) => Promise<void>;
  addSecurityUser: (user: AddSecurityUserInput) => Promise<void>;
  updateSecurityUser: (
    id: number,
    user: UpdateSecurityUserInput
  ) => Promise<void>;
  toggleSecurityUserStatus: (
    id: number,
    status: SecurityUserRecord["status"]
  ) => Promise<void>;
  updateSettings: (next: SystemSettings) => void;
  setActiveOperator: (name: string, role?: "admin" | "security" | "employee" | "") => void;
  logoutOperator: () => void;
  resetDemoData: () => void;
}

const DEFAULT_STATE: PersistedState = {
  visitors: [],
  employees: [],
  securityUsers: [],
  settings: initialSettings,
  activeOperator: "",
  activeRole: "",
  nextSequence: 24103,
};

function createUniqueToken(ref: string): string {
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  const refChecksum = ref
    .split("")
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 997, 7)
    .toString(36)
    .toUpperCase()
    .padStart(2, "0");
  return `${randomPart}${timePart}${refChecksum}`;
}

const CentryStoreContext = createContext<CentryStoreValue | null>(null);

export function CentryPassProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const visitorsRequestRef = useRef<Promise<void> | null>(null);

  const refreshVisitors = useCallback((): Promise<void> => {
    if (visitorsRequestRef.current) return visitorsRequestRef.current;

    const request = (async () => {
      try {
        const res = await authenticatedFetch(`${getApiBaseUrl()}/api/visitors`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && Array.isArray(data.visitors)) {
          setState((prev) => ({
            ...prev,
            visitors: data.visitors,
          }));
        }
      } catch {
        // Keep current state if offline/unreachable
      } finally {
        visitorsRequestRef.current = null;
      }
    })();

    visitorsRequestRef.current = request;
    return request;
  }, []);

  const refreshEmployees = useCallback(async (): Promise<void> => {
    const response = await authenticatedFetch(`${getApiBaseUrl()}/api/employees`);
    const data = await response.json();

    if (!response.ok || !data.success || !Array.isArray(data.employees)) {
      throw new Error(data.message || "Unable to load employees.");
    }

    setState((prev) => ({
      ...prev,
      employees: data.employees,
    }));
  }, []);

  const refreshSecurityUsers = useCallback(async (): Promise<void> => {
    const response = await authenticatedFetch(`${getApiBaseUrl()}/api/security-users`);
    const data = await response.json();

    if (!response.ok || !data.success || !Array.isArray(data.securityUsers)) {
      throw new Error(data.message || "Unable to load security users.");
    }

    setState((prev) => ({
      ...prev,
      securityUsers: data.securityUsers,
    }));
  }, []);

  useEffect(() => {
    let sessionOperator = "";
    let sessionRole: "admin" | "security" | "employee" | "" = "";

    try {
      const authRaw = window.sessionStorage.getItem(AUTH_SESSION_KEY);
      if (authRaw) {
        const authParsed = JSON.parse(authRaw) as {
          activeOperator?: string;
          activeRole?: "admin" | "security" | "employee" | "";
        };
        sessionOperator =
          typeof authParsed.activeOperator === "string"
            ? authParsed.activeOperator
            : "";
        sessionRole =
          authParsed.activeRole === "admin" ||
          authParsed.activeRole === "security" ||
          authParsed.activeRole === "employee"
            ? authParsed.activeRole
            : "";
      }
    } catch {
      // Ignore sessionStorage errors
    }

    try {
      const currentRaw = window.localStorage.getItem(STORAGE_KEY);
      const legacyRaw = window.localStorage.getItem(LEGACY_STATE_KEY);
      const previousRaw = window.localStorage.getItem(PREVIOUS_STATE_KEY);
      const raw = currentRaw || legacyRaw || previousRaw;

      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState> & {
          visitors?: VisitorRecord[];
        };
        setState((prev) => ({
          ...prev,
          settings: (() => {
            const settings = parsed.settings
              ? { ...prev.settings, ...parsed.settings }
              : prev.settings;
            return /^greenfield institute$/i.test(settings.institutionName.trim())
              ? { ...settings, institutionName: prev.settings.institutionName }
              : settings;
          })(),
          activeOperator: sessionOperator,
          activeRole: sessionRole,
          nextSequence:
            typeof parsed.nextSequence === "number"
              ? parsed.nextSequence
              : prev.nextSequence,
        }));
      } else {
        setState((prev) => ({
          ...prev,
          activeOperator: sessionOperator,
          activeRole: sessionRole,
        }));
      }
    } catch {
      setState((prev) => ({
        ...prev,
        activeOperator: sessionOperator,
        activeRole: sessionRole,
      }));
    } finally {
      try {
        window.localStorage.removeItem(LEGACY_STATE_KEY);
        window.localStorage.removeItem(PREVIOUS_STATE_KEY);
        window.localStorage.removeItem(LEGACY_VISITORS_KEY);
      } catch {
        // Ignore unavailable storage
      }
      setHydrated(true);
      const bearerToken = (() => {
        try {
          return window.sessionStorage.getItem(BEARER_KEY) || "";
        } catch {
          return "";
        }
      })();
      void fetch(`${getApiBaseUrl()}/api/me`, {
        headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
      })
        .then(async (response) => {
          if (!response.ok) {
            setState((prev) => ({
              ...prev,
              activeOperator: "",
              activeRole: "",
            }));
            try {
              window.sessionStorage.removeItem(AUTH_SESSION_KEY);
              window.sessionStorage.removeItem(BEARER_KEY);
            } catch {
              // Ignore unavailable storage
            }
            return;
          }
          const data = await response.json();
          const user = data.user as
            | { name?: string; username?: string; role?: "admin" | "security" | "employee" }
            | undefined;
          if (!data.success || !user) return;
          const role =
            user.role === "admin" || user.role === "security" || user.role === "employee"
              ? user.role
              : "";
          const name = user.name || user.username || "";
          setState((prev) => ({
            ...prev,
            activeOperator: name,
            activeRole: role,
          }));
          try {
            window.sessionStorage.setItem(
              AUTH_SESSION_KEY,
              JSON.stringify({ activeOperator: name, activeRole: role })
            );
          } catch {
            // Ignore unavailable storage
          }
        })
        .catch(() => {});
      void refreshVisitors();
      void refreshEmployees().catch((error: unknown) => {
        console.error("Failed to load employees from the API.", error);
      });
      void refreshSecurityUsers().catch((error: unknown) => {
        console.error("Failed to load security users from the API.", error);
      });
    }
  }, [refreshEmployees, refreshSecurityUsers, refreshVisitors]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const {
        visitors: _ignoredVisitors,
        employees: _ignoredEmployees,
        securityUsers: _ignoredSecurityUsers,
        activeOperator: _ignoredOperator,
        activeRole: _ignoredRole,
        ...persistable
      } = state;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  function registerVisitor(input: RegisterVisitorInput): VisitorRecord {
    const seq = state.nextSequence;
    const prefix = state.settings.passPrefix.trim() || "CP-";
    const ref = `${prefix}${seq}`;
    const nowTime = formatCurrentTime();
    const isImmediate = Boolean(input.markArrivedImmediately);

    const record: VisitorRecord = {
      ref,
      qrToken: createUniqueToken(ref),
      initials: computeInitials(input.name),
      name: input.name.trim(),
      mobile: input.mobile.trim(),
      email: input.email.trim(),
      organization: input.organization.trim() || "Independent Visitor",
      host: input.host.trim(),
      purpose: input.purpose,
      duration: input.duration || state.settings.defaultDuration,
      notes: input.notes.trim(),
      date: TODAY_LABEL,
      reg: nowTime,
      arrival: isImmediate ? nowTime : "",
      checkout: "",
      status: "Checked In",
      photoDataUrl: input.photoDataUrl,
      registeredBy: input.registeredBy,
    };

    setState((prev) => ({
      ...prev,
      visitors: [record, ...prev.visitors],
      nextSequence: prev.nextSequence + 1,
    }));

    return record;
  }

  function confirmArrival(
    ref: string,
    confirmedBy?: string
  ): VisitorRecord | null {
    let updated: VisitorRecord | null = null;
    const nowTime = formatCurrentTime();

    setState((prev) => ({
      ...prev,
      visitors: prev.visitors.map((v) => {
        if (v.ref.toLowerCase() !== ref.toLowerCase()) return v;
        updated = {
          ...v,
          arrival: v.arrival || nowTime,
          status: "Arrival Confirmed",
          confirmedBy,
        };
        return updated;
      }),
    }));

    return updated;
  }

  function checkOutVisitor(ref: string) {
    const nowTime = formatCurrentTime();
    setState((prev) => ({
      ...prev,
      visitors: prev.visitors.map((v) =>
        v.ref.toLowerCase() === ref.toLowerCase()
          ? {
              ...v,
              arrival: v.arrival || nowTime,
              checkout: nowTime,
              status: "Checked Out",
            }
          : v
      ),
    }));

    void authenticatedFetch(
      `${getApiBaseUrl()}/api/visitors/${encodeURIComponent(ref)}/checkout`,
      {
        method: "POST",
      }
    )
      .then(() => refreshVisitors())
      .catch(() => {});
  }

  function updateVisitorStatus(ref: string, status: VisitorStatus) {
    const nowTime = formatCurrentTime();
    setState((prev) => ({
      ...prev,
      visitors: prev.visitors.map((v) => {
        if (v.ref.toLowerCase() !== ref.toLowerCase()) return v;
        return {
          ...v,
          arrival:
            status === "Checked In" ? "" : v.arrival || nowTime,
          checkout:
            status === "Checked Out" ? v.checkout || nowTime : "",
          status,
        };
      }),
    }));
  }

  function getVisitorByRef(ref: string | null): VisitorRecord | undefined {
    if (!ref) return state.visitors[0];
    const clean = ref.trim().toLowerCase();
    return (
      state.visitors.find((v) => v.ref.toLowerCase() === clean) ||
      state.visitors[0]
    );
  }

  async function addEmployee(employee: AddEmployeeInput): Promise<void> {
    const response = await authenticatedFetch(`${getApiBaseUrl()}/api/employees`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(employee),
    });
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to add employee.");
    }

    await refreshEmployees();
  }

  async function updateEmployee(
    id: string,
    employee: UpdateEmployeeInput
  ): Promise<void> {
    const response = await authenticatedFetch(
      `${getApiBaseUrl()}/api/employees/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(employee),
      }
    );
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to update employee.");
    }

    await refreshEmployees();
  }

  async function toggleEmployeeStatus(
    id: string,
    status: EmployeeRecord["status"]
  ): Promise<void> {
    const response = await authenticatedFetch(
      `${getApiBaseUrl()}/api/employees/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }
    );
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to update employee status.");
    }

    await refreshEmployees();
  }

  async function addSecurityUser(user: AddSecurityUserInput): Promise<void> {
    const response = await authenticatedFetch(`${getApiBaseUrl()}/api/security-users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to add security user.");
    }

    if (Array.isArray(data.securityUsers)) {
      setState((prev) => ({ ...prev, securityUsers: data.securityUsers }));
    }
    await refreshSecurityUsers();
  }

  async function updateSecurityUser(
    id: number,
    user: UpdateSecurityUserInput
  ): Promise<void> {
    const response = await authenticatedFetch(
      `${getApiBaseUrl()}/api/security-users/${id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user),
      }
    );
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to update security user.");
    }

    if (Array.isArray(data.securityUsers)) {
      setState((prev) => ({ ...prev, securityUsers: data.securityUsers }));
    }
    await refreshSecurityUsers();
  }

  async function toggleSecurityUserStatus(
    id: number,
    status: SecurityUserRecord["status"]
  ): Promise<void> {
    const response = await authenticatedFetch(
      `${getApiBaseUrl()}/api/security-users/${id}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }
    );
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to update security user status.");
    }

    if (Array.isArray(data.securityUsers)) {
      setState((prev) => ({ ...prev, securityUsers: data.securityUsers }));
    }
    await refreshSecurityUsers();
  }

  function updateSettings(next: SystemSettings) {
    setState((prev) => ({
      ...prev,
      settings: next,
    }));
  }

  function setActiveOperator(
    name: string,
    role: "admin" | "security" | "employee" | "" = ""
  ) {
    setState((prev) => {
      const nextOperator = name;
      const nextRole = name ? (role || prev.activeRole) : "";
      try {
        if (nextOperator) {
          window.sessionStorage.setItem(
            AUTH_SESSION_KEY,
            JSON.stringify({
              activeOperator: nextOperator,
              activeRole: nextRole,
            })
          );
        } else {
          window.sessionStorage.removeItem(AUTH_SESSION_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      return {
        ...prev,
        activeOperator: nextOperator,
        activeRole: nextRole,
      };
    });
  }

  function logoutOperator() {
    const bearerToken = (() => {
      try {
        return window.sessionStorage.getItem(BEARER_KEY) || "";
      } catch {
        return "";
      }
    })();
    void fetch(`${getApiBaseUrl()}/api/logout`, {
      method: "POST",
      headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
    }).catch(() => {});
    try {
      window.sessionStorage.removeItem(BEARER_KEY);
    } catch {
      // Ignore unavailable storage
    }
    setActiveOperator("", "");
  }

  function resetDemoData() {
    setState(DEFAULT_STATE);
    try {
      window.sessionStorage.removeItem(AUTH_SESSION_KEY);
      window.sessionStorage.removeItem(BEARER_KEY);
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_STATE_KEY);
      window.localStorage.removeItem(PREVIOUS_STATE_KEY);
      window.localStorage.removeItem(LEGACY_VISITORS_KEY);
    } catch {
      // Ignore
    }
  }

  return (
    <CentryStoreContext.Provider
      value={{
        ...state,
        hydrated,
        refreshVisitors,
        refreshEmployees,
        refreshSecurityUsers,
        registerVisitor,
        confirmArrival,
        checkOutVisitor,
        updateVisitorStatus,
        getVisitorByRef,
        addEmployee,
        updateEmployee,
        toggleEmployeeStatus,
        addSecurityUser,
        updateSecurityUser,
        toggleSecurityUserStatus,
        updateSettings,
        setActiveOperator,
        logoutOperator,
        resetDemoData,
      }}
    >
      {children}
    </CentryStoreContext.Provider>
  );
}

export function useCentryStore(): CentryStoreValue {
  const ctx = useContext(CentryStoreContext);
  if (!ctx) {
    throw new Error("useCentryStore must be used inside CentryPassProvider");
  }
  return ctx;
}