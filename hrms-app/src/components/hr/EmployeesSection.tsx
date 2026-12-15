"use client";
import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";

export function EmployeesSection({ employees, user, onRefresh, showToast }: any) {
  const isAdmin = ["HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", designation: "" });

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
    </div>
  );
}
