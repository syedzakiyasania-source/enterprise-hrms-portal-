"use client";
import { useState } from "react";
import { Send } from "lucide-react";

export function PerformanceSection({ data, onRefresh, showToast }: any) {
  const [title, setTitle] = useState("");
  async function addOkr(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/performance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title }) });
    if (res.ok) { showToast("OKR added"); setTitle(""); onRefresh(); }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Performance, OKRs &amp; Appraisals</h1>
      <form onSubmit={addOkr} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex gap-3">
        <input required placeholder="New Objective title..." value={title} onChange={(e) => setTitle(e.target.value)} className="px-3 py-2 rounded-xl border text-sm flex-1" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Add OKR</button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data.objectives || []).map((o: any) => (
          <div key={o.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="font-semibold">{o.title}</div>
            <div className="text-xs text-slate-500 mt-1">Progress: {o.progress}% • Weight: {o.weight}%</div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden"><div className="bg-indigo-600 h-2" style={{ width: `${o.progress}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LmsSection({ data, onRefresh, showToast }: any) {
  async function enroll(courseId: string) {
    const res = await fetch("/api/lms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId }) });
    if (res.ok) { showToast("Enrolled in course"); onRefresh(); }
  }
  async function complete(enrollmentId: string) {
    const res = await fetch("/api/lms", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enrollmentId, progress: 100 }) });
    if (res.ok) { showToast("Course completed & certificate issued!"); onRefresh(); }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Learning Management System (LMS)</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data.courses || []).map((c: any) => {
          const enr = (data.enrollments || []).find((e: any) => e.courseId === c.id);
          return (
            <div key={c.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-indigo-600">{c.code}</span>
                  {c.mandatory && <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-medium">Mandatory</span>}
                </div>
                <h3 className="font-semibold mt-1">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{c.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t flex items-center justify-between">
                {enr ? (
                  <>
                    <span className="text-xs font-medium">{enr.status} ({enr.progress}%)</span>
                    {enr.status !== "COMPLETED" && <button onClick={() => complete(enr.id)} className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600 text-white">Mark Complete</button>}
                  </>
                ) : (
                  <button onClick={() => enroll(c.id)} className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 text-white">Enroll Now</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function EngagementSection({ data, employees, onRefresh, showToast }: any) {
  const [toEmployeeId, setToEmployeeId] = useState("");
  const [message, setMessage] = useState("");
  async function sendRecognition(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/engagement", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ toEmployeeId: toEmployeeId || employees[0]?.id, badgeId: data.badges?.[0]?.id, message }) });
    if (res.ok) { showToast("Recognition sent!"); setMessage(""); onRefresh(); }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Employee Engagement, Recognition &amp; eNPS</h1>
      <form onSubmit={sendRecognition} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-3">
        <select value={toEmployeeId} onChange={(e) => setToEmployeeId(e.target.value)} className="px-3 py-2 rounded-xl border text-sm">
          {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
        </select>
        <input required placeholder="Write a shout-out..." value={message} onChange={(e) => setMessage(e.target.value)} className="px-3 py-2 rounded-xl border text-sm flex-1" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold flex items-center gap-1.5"><Send className="w-4 h-4" /> Recognize</button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data.recognitions || []).map((r: any) => (
          <div key={r.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold text-indigo-600">{r.badge?.name} (+{r.badge?.points} pts)</div>
            <div className="text-sm font-medium mt-1">{r.fromEmployee?.firstName} → {r.toEmployee?.firstName}</div>
            <p className="text-xs text-slate-600 mt-1">{r.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OrgSection({ data }: any) {
  const [query, setQuery] = useState("");
  const filtered = (data.employees || []).filter((e: any) =>
    `${e.firstName} ${e.lastName} ${e.designation} ${e.department?.name}`.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Organization Directory &amp; Chart</h1>
      <input placeholder="Search directory by name, role, or department..." value={query} onChange={(e) => setQuery(e.target.value)} className="w-full max-w-md px-4 py-2.5 rounded-xl border bg-white text-sm" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((emp: any) => (
          <div key={emp.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="font-semibold">{emp.firstName} {emp.lastName}</div>
            <div className="text-xs text-indigo-600 font-medium">{emp.designation}</div>
            <div className="text-xs text-slate-500 mt-1">{emp.department?.name} • {emp.location?.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TicketsSection({ tickets, onRefresh, showToast }: any) {
  const [form, setForm] = useState({ service: "HR", category: "General", subject: "", description: "" });
  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) { showToast("Ticket created"); setForm({ service: "HR", category: "General", subject: "", description: "" }); onRefresh(); }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">HR, IT &amp; Finance Service Desk</h1>
      <form onSubmit={createTicket} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
        <select value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className="px-3 py-2 rounded-xl border text-sm">
          <option value="HR">HR</option><option value="IT">IT</option><option value="FINANCE">Finance</option>
        </select>
        <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <input required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Submit Ticket</button>
      </form>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="p-3.5">Ticket #</th><th className="p-3.5">Service</th><th className="p-3.5">Subject</th><th className="p-3.5">Status</th></tr>
          </thead>
          <tbody className="divide-y">
            {tickets.map((t: any) => (
              <tr key={t.id}>
                <td className="p-3.5 font-mono text-xs">{t.ticketNumber}</td>
                <td className="p-3.5">{t.service}</td>
                <td className="p-3.5 font-medium">{t.subject}</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs bg-amber-50 text-amber-700">{t.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
