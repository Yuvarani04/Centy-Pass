import { useEffect, useState, type FormEvent } from "react";
import type { Route } from "./+types/admin-security-users";
import { AdminConsole } from "../components/admin-console";
import { FormInput, FormSelect } from "../components/form-fields";
import { useCentryStore } from "../context/centry-store";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Security Users - Admin console - Centry Pass" },
    {
      name: "description",
      content: "Admin security users and shifts.",
    },
  ];
}

export default function AdminSecurityUsers() {
  const {
    securityUsers,
    addSecurityUser,
    refreshSecurityUsers,
    toggleSecurityUserStatus,
    updateSecurityUser,
  } = useCentryStore();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [newUsername, setNewUsername] = useState("");
  const [newName, setNewName] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [newGate, setNewGate] = useState("Main Gate");
  const [newShift, setNewShift] = useState("08:00 - 16:00");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [mobileError, setMobileError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSecurityUsers() {
      try {
        await refreshSecurityUsers();
        if (active) setError("");
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load security users."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSecurityUsers();
    const intervalId = window.setInterval(() => {
      void loadSecurityUsers();
    }, 30_000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [refreshSecurityUsers]);

  const filtered = securityUsers.filter((user) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      user.username.toLowerCase().includes(q) ||
      user.name.toLowerCase().includes(q) ||
      user.mobile.includes(q) ||
      user.gate.toLowerCase().includes(q)
    );
  });

  function clearForm() {
    setEditingId(null);
    setNewUsername("");
    setNewName("");
    setNewMobile("");
    setNewGate("Main Gate");
    setNewShift("08:00 - 16:00");
    setNewPassword("");
    setMobileError("");
  }

  function beginEdit(user: (typeof securityUsers)[number]) {
    setEditingId(user.id);
    setNewUsername(user.username);
    setNewName(user.name);
    setNewMobile(user.mobile);
    setNewGate(user.gate);
    setNewShift(user.shift);
    setNewPassword("");
    setShowAdd(true);
    setMobileError("");
    setError("");
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{10}$/.test(newMobile)) {
      setMobileError("Mobile number must be exactly 10 digits.");
      return;
    }
    setMobileError("");
    setSaving(true);
    setError("");

    try {
      const user = {
        username: newUsername.trim().toLowerCase(),
        name: newName.trim(),
        mobile: newMobile.trim(),
        gate: newGate,
        shift: newShift,
        password: newPassword,
      };

      if (editingId === null) {
        await addSecurityUser(user);
      } else {
        await updateSecurityUser(editingId, user);
      }
      clearForm();
      setShowAdd(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save security user."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusToggle(
    id: number,
    status: "Active" | "Inactive"
  ) {
    setSaving(true);
    setError("");

    try {
      await toggleSecurityUserStatus(id, status);
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? statusError.message
          : "Unable to update security user status."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminConsole activeNav="security-users">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-xl font-bold text-[#0f172a]">Security Users</h1>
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
          {showAdd ? "Close Form" : "+ Add Security User"}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSave}
          className="mb-5 bg-white border border-[#e2e8f0] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
        >
          <FormInput
            id="newSecUsername"
            label="Username"
            placeholder="e.g. security05"
            value={newUsername}
            required
            onChange={setNewUsername}
          />
          <FormInput
            id="newSecName"
            label="Officer Name"
            placeholder="e.g. P. Nair"
            value={newName}
            required
            onChange={setNewName}
          />
          <FormInput
            id="newSecMobile"
            label="Mobile Number"
            type="tel"
            placeholder="10-digit mobile number"
            value={newMobile}
            required
            error={mobileError}
            onChange={(value) => {
              setNewMobile(value.replace(/\D/g, "").slice(0, 10));
              if (mobileError) setMobileError("");
            }}
          />
          <FormSelect
            id="newSecGate"
            label="Assigned Gate"
            value={newGate}
            options={["Main Gate", "North Gate", "East Gate", "South Gate"]}
            onChange={setNewGate}
          />
          <FormSelect
            id="newSecShift"
            label="Shift"
            value={newShift}
            options={["08:00 - 16:00", "16:00 - 00:00", "00:00 - 08:00"]}
            onChange={setNewShift}
          />
          <FormInput
            id="newSecPassword"
            label={editingId === null ? "Password" : "New Password (optional)"}
            type="password"
            placeholder={
              editingId === null
                ? "At least 8 characters"
                : "Leave blank to keep current"
            }
            value={newPassword}
            required={editingId === null}
            revealable
            onChange={setNewPassword}
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-[#1d4ed8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e40af] cursor-pointer"
          >
            {saving
              ? "Saving..."
              : editingId === null
                ? "Save User"
                : "Update User"}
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
          id="secSearch"
          label="Search"
          placeholder="Username, officer name, or gate"
          value={search}
          onChange={setSearch}
        />
      </div>

      <div className="mt-5 bg-white border border-[#e2e8f0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-216 text-left text-sm">
            <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-xs text-[#475569]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Username</th>
                <th className="py-2.5 px-4 font-medium">Officer Name</th>
                <th className="py-2.5 px-4 font-medium">Mobile</th>
                <th className="py-2.5 px-4 font-medium">Assigned Gate</th>
                <th className="py-2.5 px-4 font-medium">Shift</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 px-4 text-center text-sm text-[#64748b]"
                  >
                    {loading
                      ? "Loading security users..."
                      : "No security users found."}
                  </td>
                </tr>
              ) : filtered.map((user) => (
                <tr key={user.username} className="hover:bg-[#f8fafc]">
                  <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#0f172a]">
                    {user.username}
                  </td>
                  <td className="py-2.5 px-4 text-[#0f172a]">{user.name}</td>
                  <td className="py-2.5 px-4 text-[#334155]">{user.mobile}</td>
                  <td className="py-2.5 px-4 text-[#334155]">{user.gate}</td>
                  <td className="py-2.5 px-4 text-[#334155]">{user.shift}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        user.status === "Active"
                          ? "bg-[#f0fdf4] text-[#166534]"
                          : "bg-[#f1f5f9] text-[#475569]"
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => beginEdit(user)}
                      className="mr-3 text-xs font-medium text-[#1d4ed8] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void handleStatusToggle(
                          user.id,
                          user.status === "Active" ? "Inactive" : "Active"
                        )
                      }
                      className="text-xs font-medium text-[#1d4ed8] hover:underline cursor-pointer"
                    >
                      {user.status === "Active" ? "Deactivate" : "Activate"}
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
