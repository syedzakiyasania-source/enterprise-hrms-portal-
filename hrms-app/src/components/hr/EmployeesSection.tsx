"use client";
import { useState, useEffect, useCallback } from "react";
import { Plus, RefreshCw } from "lucide-react";

export function EmployeesSection({ employees, user, onRefresh, showToast }: any) {
  const isAdmin = ["HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", designation: "" });
  const [lifecycle, setLifecycle] = useState<{ history: any[]; offboardings: any[] }>({ history: [], offboardings: [] });
  const [promoForm, setPromoForm] = useState({ employeeId: "", changeType: "PROMOTION", newValue: "", reason: "" });
  const [exitForm, setExitForm] = useState({ employeeId: "", exitType: "RESIGNATION", lastWorkingDay: "", reason: "" });

  const loadLifecycle = useCallback(async () => {
    const res = await fetch("/api/lifecycle");
    if (res.ok) setLifecycle(await res.json());
  }, []);

  useEffect(() => { loadLifecycle(); }, [loadLifecycle]);

  async function createEmployee(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (res.ok) {
      showToast(`Created ${d.employee.employeeNumber} & sent activation email`);
      setForm({ firstName: "", lastName: "", email: "", designation: "" });
      onRefresh();
    } else showToast(d.error || "Failed to create employee");
  }

  async function resendInvite(id: string) {
    const res = await fetch(`/api/employees/${id}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Admin resent activation link" }),
    });
    if (res.ok) { showToast("Activation email resent (prior tokens invalidated)"); onRefresh(); }
  }

  async function updateDesignation(id: string, designation: string) {
    const res = await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ designation }),
    });
    if (res.ok) { showToast("Designation updated"); onRefresh(); }
    else showToast("Failed to update designation");
  }

  async function updateRole(id: string, role: string) {
    const res = await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (res.ok) { showToast("Role updated"); onRefresh(); }
    else showToast("Failed to update role");
  }

  async function submitPromo(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/lifecycle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...promoForm, employeeId: promoForm.employeeId || employees[0]?.id }),
    });
    if (res.ok) { showToast("Employment history recorded"); setPromoForm({ employeeId: "", changeType: "PROMOTION", newValue: "", reason: "" }); loadLifecycle(); onRefresh(); }
    else showToast("Failed to record history");
  }

  async function submitExit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/lifecycle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "OFFBOARDING", ...exitForm, employeeId: isAdmin ? (exitForm.employeeId || employees[0]?.id) : undefined }),
    });
    if (res.ok) { showToast("Offboarding initiated"); setExitForm({ employeeId: "", exitType: "RESIGNATION", lastWorkingDay: "", reason: "" }); loadLifecycle(); }
    else showToast("Failed to initiate offboarding");
  }

  async function toggleClearance(id: string, field: string, val: boolean | string) {
    const res = await fetch("/api/lifecycle", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, [field]: val }),
    });
    if (res.ok) { showToast("Offboarding updated"); loadLifecycle(); onRefresh(); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Employee Management &amp; Onboarding</h1>
      {isAdmin && (
        <form onSubmit={createEmployee} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-3">
          <input placeholder="First Name" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Last Name" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Work Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Designation" required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-1.5">
            <Plus className="w-4 h-4" /> Register &amp; Invite
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3.5">Emp #</th><th className="p-3.5">Name</th><th className="p-3.5">Designation</th>
              {isAdmin && <th className="p-3.5">Role</th>}<th className="p-3.5">Department</th><th className="p-3.5">Status</th>
              {isAdmin && <th className="p-3.5">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {employees.map((emp: any) => (
              <tr key={emp.id} className="hover:bg-slate-50">
                <td className="p-3.5 font-mono text-xs">{emp.employeeNumber}</td>
                <td className="p-3.5 font-medium">{emp.firstName} {emp.lastName}<div className="text-xs text-slate-400">{emp.email}</div></td>
                <td className="p-3.5">
                  {isAdmin ? (
                    <input defaultValue={emp.designation} onBlur={(e) => { if (e.target.value && e.target.value !== emp.designation) updateDesignation(emp.id, e.target.value); }} className="px-2 py-1 rounded-lg border border-slate-200 text-xs w-44" />
                  ) : emp.designation}
                </td>
                {isAdmin && (
                  <td className="p-3.5">
                    <select defaultValue={emp.user?.role || "EMPLOYEE"} onChange={(e) => updateRole(emp.id, e.target.value)} className="px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white">
                      <option value="EMPLOYEE">EMPLOYEE</option><option value="MANAGER">MANAGER</option><option value="HR_ADMIN">HR_ADMIN</option>
                      <option value="FINANCE_ADMIN">FINANCE_ADMIN</option><option value="IT_ADMIN">IT_ADMIN</option><option value="LMS_ADMIN">LMS_ADMIN</option><option value="SYS_ADMIN">SYS_ADMIN</option>
                    </select>
                  </td>
                )}
                <td className="p-3.5">{emp.department?.name}</td>
                <td className="p-3.5">
                  {emp.employmentStatus ? <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-700 font-medium">{emp.employmentStatus}</span> : <span className="text-xs text-slate-400">Restricted</span>}
                </td>
                {isAdmin && (
                  <td className="p-3.5">
                    <button onClick={() => resendInvite(emp.id)} className="text-xs px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3" /> Resend Invite
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Employment History & Offboarding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {isAdmin && (
          <form onSubmit={submitPromo} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-semibold text-sm uppercase text-slate-500">Record Promotion / Transfer</h2>
            <div className="grid grid-cols-2 gap-2">
              <select value={promoForm.employeeId} onChange={(e) => setPromoForm({ ...promoForm, employeeId: e.target.value })} className="px-3 py-2 rounded-xl border text-xs">
                {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
              </select>
              <select value={promoForm.changeType} onChange={(e) => setPromoForm({ ...promoForm, changeType: e.target.value })} className="px-3 py-2 rounded-xl border text-xs">
                <option value="PROMOTION">Promotion</option><option value="TRANSFER">Transfer</option><option value="MANAGER_CHANGE">Manager Change</option>
              </select>
              <input required placeholder="New Designation / Dept" value={promoForm.newValue} onChange={(e) => setPromoForm({ ...promoForm, newValue: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
              <input required placeholder="Reason" value={promoForm.reason} onChange={(e) => setPromoForm({ ...promoForm, reason: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Save History</button>
          </form>
        )}

        <form onSubmit={submitExit} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="font-semibold text-sm uppercase text-slate-500">Initiate Offboarding / Resignation</h2>
          <div className="grid grid-cols-2 gap-2">
            {isAdmin && (
              <select value={exitForm.employeeId} onChange={(e) => setExitForm({ ...exitForm, employeeId: e.target.value })} className="px-3 py-2 rounded-xl border text-xs">
                {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
              </select>
            )}
            <input type="date" required value={exitForm.lastWorkingDay} onChange={(e) => setExitForm({ ...exitForm, lastWorkingDay: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <input required placeholder="Exit Reason" value={exitForm.reason} onChange={(e) => setExitForm({ ...exitForm, reason: e.target.value })} className="px-3 py-2 rounded-xl border text-xs col-span-2" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">Initiate Exit</button>
        </form>
      </div>

      {lifecycle.offboardings.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b uppercase text-slate-500">
              <tr><th className="p-3">Employee</th><th className="p-3">LWD</th><th className="p-3">Clearances (KT / Assets / IT / HR / Fin)</th><th className="p-3">Status</th>{isAdmin && <th className="p-3">Action</th>}</tr>
            </thead>
            <tbody className="divide-y">
              {lifecycle.offboardings.map((o: any) => (
                <tr key={o.id}>
                  <td className="p-3 font-medium">{o.employee?.firstName} {o.employee?.lastName}</td>
                  <td className="p-3">{o.lastWorkingDay.slice(0, 10)}</td>
                  <td className="p-3 space-x-2">
                    {["ktDone", "assetsReturned", "itRevoked", "hrCleared", "financeCleared"].map((f) => (
                      <label key={f} className="inline-flex items-center gap-1">
                        <input type="checkbox" checked={o[f]} disabled={!isAdmin} onChange={(e) => toggleClearance(o.id, f, e.target.checked)} />
                        <span>{f.replace(/Done|Returned|Revoked|Cleared/, "")}</span>
                      </label>
                    ))}
                  </td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-slate-100">{o.status}</span></td>
                  {isAdmin && (
                    <td className="p-3">
                      {o.status !== "COMPLETED" && <button onClick={() => toggleClearance(o.id, "status", "COMPLETED")} className="px-2 py-1 rounded bg-emerald-600 text-white">Complete Exit</button>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
