"use client";
import { useState } from "react";

export function LeaveSection({ data, user, onRefresh, showToast }: any) {
  const isApprover = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [form, setForm] = useState({ leaveTypeId: "", startDate: "", endDate: "", partialDay: "FULL", reason: "" });

  async function submitLeave(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, leaveTypeId: form.leaveTypeId || data.leaveTypes?.[0]?.id }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast("Leave request submitted");
      setForm({ leaveTypeId: "", startDate: "", endDate: "", partialDay: "FULL", reason: "" });
      onRefresh();
    } else showToast(d.error || "Failed");
  }

  async function decide(id: string, decision: string) {
    await fetch("/api/leave", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, decision }) });
    showToast(`Leave ${decision.toLowerCase()}`);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Leave Application</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(data.balances || []).map((b: any) => (
          <div key={b.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold text-slate-500 uppercase">{b.leaveType.name}</div>
            <div className="text-2xl font-bold text-indigo-600 mt-1">{b.available} <span className="text-xs text-slate-400">available • {b.used} used</span></div>
          </div>
        ))}
      </div>
      <form onSubmit={submitLeave} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-3">
        <select value={form.leaveTypeId} onChange={(e) => setForm({ ...form, leaveTypeId: e.target.value })} className="px-3 py-2 rounded-xl border text-sm">
          {(data.leaveTypes || []).map((lt: any) => <option key={lt.id} value={lt.id}>{lt.name}</option>)}
        </select>
        <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <input type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <input placeholder="Reason" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Apply Leave</button>
      </form>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="p-3.5">Employee</th><th className="p-3.5">Type</th><th className="p-3.5">Dates</th><th className="p-3.5">Days</th><th className="p-3.5">Status</th><th className="p-3.5">Action</th></tr>
          </thead>
          <tbody className="divide-y">
            {(data.requests || []).length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400 text-sm">No leave applications found.</td></tr>
            ) : (data.requests || []).map((r: any) => (
              <tr key={r.id}>
                <td className="p-3.5">{r.employee?.firstName} {r.employee?.lastName}</td>
                <td className="p-3.5">{r.leaveType?.name}</td>
                <td className="p-3.5 text-xs">{r.startDate.slice(0, 10)} → {r.endDate.slice(0, 10)}</td>
                <td className="p-3.5">{r.days}</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 font-medium">{r.status}</span></td>
                <td className="p-3.5 flex gap-2">
                  {isApprover && r.status === "PENDING" && (
                    <>
                      <button onClick={() => decide(r.id, "APPROVED")} className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700">Approve</button>
                      <button onClick={() => decide(r.id, "REJECTED")} className="text-xs px-2 py-1 rounded bg-red-50 text-red-700">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CompOffSection({ data, user, onRefresh, showToast }: any) {
  const isApprover = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [form, setForm] = useState({ earnedDate: "", days: "1", reason: "" });
  const approvedDays = (data.compOffs || []).filter((c: any) => c.status === "APPROVED").reduce((s: number, c: any) => s + c.days, 0);

  async function submitCompOff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/leave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "COMP_OFF", ...form }) });
    if (res.ok) { showToast("Comp-Off application submitted"); setForm({ earnedDate: "", days: "1", reason: "" }); onRefresh(); }
    else showToast("Failed to submit Comp-Off");
  }

  async function decide(id: string, decision: string) {
    await fetch("/api/leave", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "COMP_OFF", id, decision }) });
    showToast(`Comp-Off ${decision.toLowerCase()}`);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Comp-Off Application</h1>
        <div className="bg-white px-4 py-2 rounded-xl border text-sm">Approved Balance: <strong className="text-indigo-600">{approvedDays} day(s)</strong></div>
      </div>
      <form onSubmit={submitCompOff} className="bg-white p-5 rounded-2xl border shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
        <input type="date" required value={form.earnedDate} onChange={(e) => setForm({ ...form, earnedDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <input type="number" step="0.5" min="0.5" required placeholder="Days" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <input required placeholder="Extra work reason & details" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Apply Comp-Off</button>
      </form>
      <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="p-3.5">Employee</th><th className="p-3.5">Work Date</th><th className="p-3.5">Days</th><th className="p-3.5">Reason</th><th className="p-3.5">Status</th><th className="p-3.5">Action</th></tr>
          </thead>
          <tbody className="divide-y">
            {(data.compOffs || []).length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400 text-sm">No Comp-Off requests found.</td></tr>
            ) : (data.compOffs || []).map((c: any) => (
              <tr key={c.id}>
                <td className="p-3.5">{c.employee?.firstName} {c.employee?.lastName}</td>
                <td className="p-3.5 text-xs">{c.earnedDate.slice(0, 10)}</td>
                <td className="p-3.5">{c.days}</td>
                <td className="p-3.5">{c.reason}</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs bg-slate-100">{c.status}</span></td>
                <td className="p-3.5 flex gap-2">
                  {isApprover && c.status === "PENDING" && (
                    <>
                      <button onClick={() => decide(c.id, "APPROVED")} className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700">Approve</button>
                      <button onClick={() => decide(c.id, "REJECTED")} className="text-xs px-2 py-1 rounded bg-red-50 text-red-700">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function WfhSection({ data, user, onRefresh, showToast }: any) {
  const isApprover = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [form, setForm] = useState({ startDate: "", endDate: "", workLocation: "Home", reason: "" });

  async function submitWfh(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/leave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "WFH", ...form }) });
    if (res.ok) { showToast("WFH request submitted"); setForm({ startDate: "", endDate: "", workLocation: "Home", reason: "" }); onRefresh(); }
    else showToast("Failed to submit WFH");
  }

  async function decide(id: string, decision: string) {
    await fetch("/api/leave", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "WFH", id, decision }) });
    showToast(`WFH ${decision.toLowerCase()}`);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Work From Home (WFH) Application</h1>
      <form onSubmit={submitWfh} className="bg-white p-5 rounded-2xl border shadow-sm grid grid-cols-1 md:grid-cols-5 gap-3">
        <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <input type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <input placeholder="Work Location / Mode" value={form.workLocation} onChange={(e) => setForm({ ...form, workLocation: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <input required placeholder="Reason & work details" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Apply WFH</button>
      </form>
      <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="p-3.5">Employee</th><th className="p-3.5">Dates</th><th className="p-3.5">Location</th><th className="p-3.5">Reason</th><th className="p-3.5">Status</th><th className="p-3.5">Action</th></tr>
          </thead>
          <tbody className="divide-y">
            {(data.wfhRequests || []).length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400 text-sm">No WFH requests found.</td></tr>
            ) : (data.wfhRequests || []).map((w: any) => (
              <tr key={w.id}>
                <td className="p-3.5">{w.employee?.firstName} {w.employee?.lastName}</td>
                <td className="p-3.5 text-xs">{w.startDate.slice(0, 10)} → {w.endDate.slice(0, 10)}</td>
                <td className="p-3.5">{w.workLocation}</td>
                <td className="p-3.5">{w.reason}</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs bg-slate-100">{w.status}</span></td>
                <td className="p-3.5 flex gap-2">
                  {isApprover && w.status === "PENDING" && (
                    <>
                      <button onClick={() => decide(w.id, "APPROVED")} className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700">Approve</button>
                      <button onClick={() => decide(w.id, "REJECTED")} className="text-xs px-2 py-1 rounded bg-red-50 text-red-700">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
