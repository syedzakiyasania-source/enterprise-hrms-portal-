"use client";
import { useState, useEffect, useCallback } from "react";

const INDIAN_STATES = ["ALL", "Maharashtra", "Karnataka", "Delhi", "Telangana", "Tamil Nadu", "Gujarat", "West Bengal"];

export function LeaveSection({ data, user, onRefresh, showToast }: any) {
  const isApprover = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const isHr = ["HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [form, setForm] = useState({ leaveTypeId: "", startDate: "", endDate: "", partialDay: "FULL", reason: "" });
  const [year, setYear] = useState("2026");
  const [stateFilter, setStateFilter] = useState("");
  const [holidays, setHolidays] = useState<any[]>([]);
  const [holForm, setHolForm] = useState({ name: "", date: "", state: "ALL", holidayType: "NATIONAL" });

  const loadHolidays = useCallback(async () => {
    const params = new URLSearchParams({ year, ...(stateFilter ? { state: stateFilter } : {}) });
    const res = await fetch(`/api/holidays?${params.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setHolidays(d.holidays || []);
    }
  }, [year, stateFilter]);

  useEffect(() => { loadHolidays(); }, [loadHolidays]);

  async function addHoliday(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/holidays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(holForm),
    });
    const d = await res.json();
    if (res.ok) { showToast("Holiday added"); setHolForm({ name: "", date: "", state: "ALL", holidayType: "NATIONAL" }); loadHolidays(); }
    else showToast(d.error || "Failed to add holiday");
  }

  async function toggleHoliday(id: string, active: boolean) {
    await fetch("/api/holidays", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, active }) });
    showToast(active ? "Holiday activated" : "Holiday deactivated");
    loadHolidays();
  }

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

      {/* State-wise Holiday Calendar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">State-wise Holiday Calendar ({year})</h2>
          <div className="flex gap-2">
            <select value={year} onChange={(e) => setYear(e.target.value)} className="px-3 py-1.5 rounded-xl border text-xs bg-white">
              <option value="2026">2026</option><option value="2027">2027</option>
            </select>
            {isApprover && (
              <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="px-3 py-1.5 rounded-xl border text-xs bg-white">
                <option value="">All States</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s === "ALL" ? "National (ALL)" : s}</option>)}
              </select>
            )}
          </div>
        </div>

        {isHr && (
          <form onSubmit={addHoliday} className="grid grid-cols-1 md:grid-cols-5 gap-2">
            <input required placeholder="Holiday Name" value={holForm.name} onChange={(e) => setHolForm({ ...holForm, name: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <input type="date" required value={holForm.date} onChange={(e) => setHolForm({ ...holForm, date: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <select value={holForm.state} onChange={(e) => setHolForm({ ...holForm, state: e.target.value })} className="px-3 py-2 rounded-xl border text-xs bg-white">
              {INDIAN_STATES.map((s) => <option key={s} value={s}>{s === "ALL" ? "National (ALL)" : s}</option>)}
            </select>
            <select value={holForm.holidayType} onChange={(e) => setHolForm({ ...holForm, holidayType: e.target.value })} className="px-3 py-2 rounded-xl border text-xs bg-white">
              <option value="NATIONAL">National</option><option value="STATE_PUBLIC">State Public</option><option value="OPTIONAL">Optional / Restricted</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Add Holiday</button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {holidays.length === 0 ? (
            <div className="text-xs text-slate-400 col-span-3">No holidays configured for this selection.</div>
          ) : holidays.map((h: any) => (
            <div key={h.id} className={`p-3 rounded-xl border text-xs flex items-center justify-between ${h.active ? "bg-slate-50" : "bg-rose-50 opacity-60"}`}>
              <div>
                <div className="font-semibold text-slate-900">{h.name}</div>
                <div className="text-slate-500">{h.date.slice(0, 10)} • {h.state || "ALL"} • {h.holidayType}</div>
              </div>
              {isHr && (
                <button onClick={() => toggleHoliday(h.id, !h.active)} className="px-2 py-1 rounded border bg-white text-[11px]">
                  {h.active ? "Deactivate" : "Activate"}
                </button>
              )}
            </div>
          ))}
        </div>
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
