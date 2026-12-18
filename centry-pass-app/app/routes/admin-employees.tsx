import { useEffect, useState, type FormEvent } from "react";
import type { Route } from "./+types/admin-employees";
import { AdminConsole } from "../components/admin-console";
import { FormInput } from "../components/form-fields";
import { useCentryStore } from "../context/centry-store";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Employees - Admin console - Centry Pass" },
    {
      name: "description",
      content: "Admin employees directory and host lookup.",
    },
  ];
}

export default function AdminEmployees() {
  const {
    employees,
    addEmployee,
    updateEmployee,
    refreshEmployees,
  } = useCentryStore();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [newEmployeeId, setNewEmployeeId] = useState("");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState("Staff");
  const [newPin, setNewPin] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [pinError, setPinError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadEmployees() {
      try {
        await refreshEmployees();
        if (active) setError("");
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load employees."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadEmployees();
    const intervalId = window.setInterval(() => {
      void loadEmployees();
    }, 30_000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [refreshEmployees]);

  const filtered = employees.filter((emp) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      emp.name.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      emp.role.toLowerCase().includes(q);
    return matchesSearch;
  });

  function clearForm() {
    setEditingId(null);
    setNewEmployeeId("");
    setNewName("");
    setNewEmail("");
    setNewRole("Staff");
    setNewPin("");
    setPinError("");
  }

  function beginEdit(employee: (typeof employees)[number]) {
    setEditingId(employee.id);
    setNewEmployeeId(employee.id);
    setNewName(employee.name);
    setNewEmail(employee.email);
    setNewRole(employee.role);
    setNewPin("");
    setShowAdd(true);
    setPinError("");
    setError("");
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (editingId === null || newPin !== "") {
      if (!/^\d{4}$/.test(newPin)) {
        setPinError("Host PIN must be exactly 4 digits.");
        return;
      }
    }
    setPinError("");
    setSaving(true);
    setError("");

    try {
      const employee = {
        employeeId: newEmployeeId.trim(),
        name: newName.trim(),
        email: newEmail.trim(),
        role: newRole.trim() || "Staff",
        pin: newPin,
      };

      if (editingId === null) {
        await addEmployee({
          employeeId: employee.employeeId,
          name: employee.name,
          email: employee.email,
          pin: employee.pin,
        });
      } else {
        await updateEmployee(editingId, {
          ...employee,
          pin: newPin || undefined,
        });
      }
      clearForm();
      setShowAdd(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save employee."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminConsole activeNav="employees">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-xl font-bold text-[#0f172a]">Employees</h1>
        <button
          type="button"
          onClick={() => {
            if (showAdd) {
              clearForm();
              setShowAdd(false);
            } else {
              clearForm();
              setShowAdd(true);
            }
          }}
          className="rounded-md bg-[#1d4ed8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e40af] cursor-pointer"
        >
          {showAdd ? "Close Form" : "+ Add Employee"}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSave}
          className="mb-5 bg-white border border-[#e2e8f0] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end"
        >
          <FormInput
            id="newEmpId"
            label="Employee ID"
            placeholder="e.g. EMP-104"
            value={newEmployeeId}
            required
            onChange={setNewEmployeeId}
          />
          <FormInput
            id="newEmpName"
            label="Full Name"
            placeholder="e.g. Meera Krishnan"
            value={newName}
            required
            onChange={setNewName}
          />
          <FormInput
            id="newEmpEmail"
            label="Email"
            type="email"
            placeholder="name@example.edu"
            value={newEmail}
            required
            onChange={setNewEmail}
          />
          {editingId !== null && (
            <FormInput
              id="newEmpRole"
              label="Role"
              placeholder="e.g. Coordinator"
              value={newRole}
              onChange={setNewRole}
            />
          )}
          <FormInput
            id="newEmpPin"
            label={
              editingId === null
                ? "4-digit Host PIN"
                : "New 4-digit Host PIN (optional)"
            }
            type="password"
            placeholder={
              editingId === null
                ? "Enter 4-digit PIN"
                : "Leave blank to keep current"
            }
            value={newPin}
            required={editingId === null}
            error={pinError}
            revealable
            onChange={(value) => {
              setNewPin(value.replace(/\D/g, "").slice(0, 4));
              if (pinError) setPinError("");
            }}
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-[#1d4ed8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e40af] cursor-pointer"
          >
            {saving
              ? "Saving..."
              : editingId === null
                ? "Save Employee"
                : "Update Employee"}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mb-4 text-sm font-medium text-[#dc2626]">
          {error}
        </p>
      )}

      <div className="bg-white border border-[#e2e8f0] rounded-lg p-4">
        <FormInput
          id="empSearch"
          label="Search"
          placeholder="Name, email, or role"
          value={search}
          onChange={setSearch}
        />
      </div>

      <div className="mt-5 bg-white border border-[#e2e8f0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-2xl text-left text-sm">
            <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-xs text-[#475569]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Employee</th>
                <th className="py-2.5 px-4 font-medium">Email</th>
                <th className="py-2.5 px-4 font-medium">Role</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 px-4 text-center text-sm text-[#64748b]"
                  >
                    {loading ? "Loading employees..." : "No employees found."}
                  </td>
                </tr>
              ) : filtered.map((emp) => (
                <tr key={emp.id} className="hover:bg-[#f8fafc]">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e2e8f0] text-xs font-semibold text-[#334155]">
                        {emp.initials}
                      </span>
                      <span className="font-medium text-[#0f172a]">
                        {emp.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-[#334155]">{emp.email}</td>
                  <td className="py-2.5 px-4 text-[#334155]">{emp.role}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        emp.status === "Active"
                          ? "bg-[#f0fdf4] text-[#166534]"
                          : "bg-[#fffbeb] text-[#b45309]"
                      }`}
                    >
                      {emp.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => beginEdit(emp)}
                      className="text-xs font-medium text-[#1d4ed8] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminConsole>
  );
}
