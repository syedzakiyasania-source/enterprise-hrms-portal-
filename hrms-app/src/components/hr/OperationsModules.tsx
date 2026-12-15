"use client";
import { useState } from "react";
import { MapPin, Camera } from "lucide-react";

export function AttendanceSection({ data, onRefresh, showToast }: any) {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);

  function captureLocation() {
    if (!navigator.geolocation) return showToast("Geolocation not supported");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude }); showToast("Location captured"); },
      () => { setCoords({ lat: 40.7484, lon: -73.9857 }); showToast("Using HQ demo coordinates"); }
    );
  }

  async function punch(eventType: "CHECK_IN" | "CHECK_OUT") {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType, latitude: coords?.lat ?? 40.7484, longitude: coords?.lon ?? -73.9857, accuracyM: 15 }),
    });
    if (res.ok) { showToast(`${eventType.replace("_", " ")} recorded with geofence check`); onRefresh(); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Attendance, Geo-Fencing &amp; Shifts</h1>
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3">
        <button onClick={captureLocation} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium flex items-center gap-2">
          <MapPin className="w-4 h-4 text-indigo-600" /> {coords ? `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}` : "Capture GPS"}
        </button>
        <button onClick={() => punch("CHECK_IN")} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold flex items-center gap-2"><Camera className="w-4 h-4" /> Check In</button>
        <button onClick={() => punch("CHECK_OUT")} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold">Check Out</button>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="p-3.5">Employee</th><th className="p-3.5">Event</th><th className="p-3.5">Server Time</th><th className="p-3.5">Geofence</th></tr>
          </thead>
          <tbody className="divide-y">
            {(data.events || []).map((ev: any) => (
              <tr key={ev.id}>
                <td className="p-3.5">{ev.employee?.firstName} {ev.employee?.lastName}</td>
                <td className="p-3.5 font-medium">{ev.eventType}</td>
                <td className="p-3.5 text-xs">{new Date(ev.serverTime).toLocaleString()}</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs bg-indigo-50 text-indigo-700">{ev.geofenceResult}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PayrollSection({ data, employees, user, onRefresh, showToast }: any) {
  const isAdmin = ["FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [form, setForm] = useState({ employeeId: "", basicSalary: "5000", hra: "2000", allowances: "1000", otherEarnings: "0", pfDeduction: "600", professionalTax: "200", tds: "700", otherDeductions: "0" });

  async function saveStructure(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/payroll", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "STRUCTURE", ...form, employeeId: form.employeeId || employees[0]?.id }) });
    if (res.ok) { showToast("Salary structure saved!"); onRefresh(); } else showToast("Failed to save salary structure");
  }

  async function processPayroll() {
    const res = await fetch("/api/payroll", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "RUN", month }) });
    const d = await res.json();
    if (res.ok) { showToast(`Processed payroll for ${d.processedCount} employee(s)`); onRefresh(); } else showToast(d.error || "Failed to process payroll");
  }

  function downloadPayslipPdf(run: any) {
    const win = window.open("", "_blank", "width=800,height=700");
    if (!win) return;
    win.document.write(`<html><head><title>Payslip - ${run.month}</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}</style></head><body><h2>Enterprise HRMS — Official Payslip (${run.month})</h2><p><strong>Employee:</strong> ${run.employee?.firstName} ${run.employee?.lastName} (${run.employee?.employeeNumber})<br/><strong>Designation:</strong> ${run.employee?.designation}</p><table><tr><th>Earnings</th><th>Amount</th><th>Deductions</th><th>Amount</th></tr><tr><td>Basic Salary</td><td>$${run.basicSalary.toLocaleString()}</td><td>PF</td><td>$${run.pfDeduction.toLocaleString()}</td></tr><tr><td>HRA</td><td>$${run.hra.toLocaleString()}</td><td>Professional Tax</td><td>$${run.professionalTax.toLocaleString()}</td></tr><tr><td>Allowances</td><td>$${run.allowances.toLocaleString()}</td><td>TDS</td><td>$${run.tds.toLocaleString()}</td></tr><tr><td>Other Earnings</td><td>$${run.otherEarnings.toLocaleString()}</td><td>Other Deductions</td><td>$${run.otherDeductions.toLocaleString()}</td></tr><tr><th>Gross Salary</th><th>$${run.grossSalary.toLocaleString()}</th><th>Total Deductions</th><th>$${run.totalDeductions.toLocaleString()}</th></tr></table><h3>Net Salary Payable: $${run.netSalary.toLocaleString()}</h3><script>window.print();</script></body></html>`);
    win.document.close();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Payroll &amp; Payslips</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border shadow-sm"><div className="text-xs uppercase text-slate-500 font-semibold">Total Gross</div><div className="text-2xl font-bold text-indigo-600 mt-1">${(data.summary?.totalGross || 0).toLocaleString()}</div></div>
        <div className="bg-white p-4 rounded-2xl border shadow-sm"><div className="text-xs uppercase text-slate-500 font-semibold">Total Deductions</div><div className="text-2xl font-bold text-rose-600 mt-1">${(data.summary?.totalDeductions || 0).toLocaleString()}</div></div>
        <div className="bg-white p-4 rounded-2xl border shadow-sm"><div className="text-xs uppercase text-slate-500 font-semibold">Total Net Paid</div><div className="text-2xl font-bold text-emerald-600 mt-1">${(data.summary?.totalNet || 0).toLocaleString()}</div></div>
      </div>
      {isAdmin && (
        <div className="bg-white p-5 rounded-2xl border shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Configure Employee Salary &amp; Process Monthly Payroll</h2>
            <div className="flex gap-2">
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="px-3 py-1.5 rounded-xl border text-sm" />
              <button type="button" onClick={processPayroll} className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">Run Monthly Payroll</button>
            </div>
          </div>
          <form onSubmit={saveStructure} className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
            <select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className="px-3 py-2 rounded-xl border text-xs col-span-2 md:col-span-1">
              {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
            </select>
            <input type="number" placeholder="Basic" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <input type="number" placeholder="HRA" value={form.hra} onChange={(e) => setForm({ ...form, hra: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <input type="number" placeholder="Allowances" value={form.allowances} onChange={(e) => setForm({ ...form, allowances: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <input type="number" placeholder="PF" value={form.pfDeduction} onChange={(e) => setForm({ ...form, pfDeduction: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <input type="number" placeholder="Prof. Tax" value={form.professionalTax} onChange={(e) => setForm({ ...form, professionalTax: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <input type="number" placeholder="TDS" value={form.tds} onChange={(e) => setForm({ ...form, tds: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Save Structure</button>
          </form>
        </div>
      )}
      <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="p-3.5">Month</th><th className="p-3.5">Employee</th><th className="p-3.5">Gross</th><th className="p-3.5">Deductions</th><th className="p-3.5">Net Salary</th><th className="p-3.5">Payslip</th></tr>
          </thead>
          <tbody className="divide-y">
            {(data.runs || []).map((r: any) => (
              <tr key={r.id}>
                <td className="p-3.5 font-mono text-xs">{r.month}</td>
                <td className="p-3.5">{r.employee?.firstName} {r.employee?.lastName}</td>
                <td className="p-3.5">${r.grossSalary.toLocaleString()}</td>
                <td className="p-3.5 text-rose-600">${r.totalDeductions.toLocaleString()}</td>
                <td className="p-3.5 font-bold text-emerald-700">${r.netSalary.toLocaleString()}</td>
                <td className="p-3.5"><button onClick={() => downloadPayslipPdf(r)} className="text-xs px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-medium">Download PDF</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TaxSection({ data, onRefresh, showToast }: any) {
  const [component, setComponent] = useState("80C / 401k");
  const [amount, setAmount] = useState("15000");

  async function submitDecl(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tax", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ component, amount }) });
    if (res.ok) { showToast("Tax declaration submitted"); onRefresh(); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Taxation &amp; Salary Documents</h1>
      <form onSubmit={submitDecl} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-3">
        <input value={component} onChange={(e) => setComponent(e.target.value)} className="px-3 py-2 rounded-xl border text-sm" placeholder="Component" />
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="px-3 py-2 rounded-xl border text-sm" placeholder="Amount" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Submit Tax Declaration</button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="font-semibold mb-3">Tax Computation Sheets</h2>
          {(data.computations || []).map((c: any) => (
            <div key={c.id} className="p-3 rounded-xl bg-slate-50 text-sm mb-2">
              <div className="font-medium">FY {c.taxYear} ({c.configVersion})</div>
              <div className="text-xs text-slate-600">Gross: ${c.grossIncome.toLocaleString()} • Taxable: ${c.taxableIncome.toLocaleString()} • Tax: ${c.taxPayable.toLocaleString()}</div>
            </div>
          ))}
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="font-semibold mb-3">Salary-Related Documents</h2>
          {(data.salaryDocs || []).map((s: any) => (
            <div key={s.id} className="p-3 rounded-xl bg-slate-50 text-sm mb-2">
              <div className="font-medium">{s.title}</div>
              <div className="text-xs text-slate-600">Annual CTC: ${s.annualCtc.toLocaleString()} • Effective {s.effectiveDate.slice(0, 10)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ExpenseSection({ data, user, onRefresh, showToast }: any) {
  const isApprover = ["MANAGER", "FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const isFinance = ["FINANCE_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [travelForm, setTravelForm] = useState({ destination: "", startDate: "", endDate: "", purpose: "", clientVisited: "", travelMode: "Flight", accommodation: "", estimatedAmount: "", supportingDocName: "" });
  const [claimForm, setClaimForm] = useState({ expenseDate: "", category: "TRAVEL", merchant: "", description: "", clientDetails: "", amount: "", receiptName: "" });
  const [uploading, setUploading] = useState(false);

  async function uploadFile(file: File, moduleName: "TRAVEL" | "EXPENSE"): Promise<string | null> {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("module", moduleName);
      const res = await fetch("/api/files", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) {
        showToast(d.error || "File upload failed");
        return null;
      }
      showToast(`Uploaded ${d.originalName}`);
      return d.downloadUrl;
    } catch {
      showToast("File upload error");
      return null;
    } finally {
      setUploading(false);
    }
  }

  async function submitTravel(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/expense", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "TRAVEL", ...travelForm }) });
    if (res.ok) { showToast("Travel requisition submitted"); setTravelForm({ destination: "", startDate: "", endDate: "", purpose: "", clientVisited: "", travelMode: "Flight", accommodation: "", estimatedAmount: "", supportingDocName: "" }); onRefresh(); }
    else showToast("Failed to submit travel requisition");
  }

  async function submitClaim(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/expense", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(claimForm) });
    if (res.ok) { showToast("Expense claim submitted"); setClaimForm({ expenseDate: "", category: "TRAVEL", merchant: "", description: "", clientDetails: "", amount: "", receiptName: "" }); onRefresh(); }
    else showToast("Failed to submit expense claim");
  }

  async function decide(kind: "TRAVEL" | "CLAIM", id: string, decision: string) {
    await fetch("/api/expense", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id, decision }) });
    showToast(`${kind === "TRAVEL" ? "Travel" : "Claim"} ${decision}`);
    onRefresh();
  }

  const totalClaimed = (data.expenseClaims || []).reduce((s: number, c: any) => s + c.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Travel &amp; Expense Management</h1>
        <div className="bg-white px-4 py-2 rounded-xl border text-sm">Total Claimed: <strong className="text-indigo-600">${totalClaimed.toLocaleString()}</strong></div>
      </div>
      <form onSubmit={submitTravel} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="font-semibold text-sm uppercase text-slate-500">1. Travel Requisition Form</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required placeholder="Destination & Location" value={travelForm.destination} onChange={(e) => setTravelForm({ ...travelForm, destination: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required type="date" value={travelForm.startDate} onChange={(e) => setTravelForm({ ...travelForm, startDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required type="date" value={travelForm.endDate} onChange={(e) => setTravelForm({ ...travelForm, endDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required placeholder="Purpose of Travel" value={travelForm.purpose} onChange={(e) => setTravelForm({ ...travelForm, purpose: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Company / Client Visited" value={travelForm.clientVisited} onChange={(e) => setTravelForm({ ...travelForm, clientVisited: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <select value={travelForm.travelMode} onChange={(e) => setTravelForm({ ...travelForm, travelMode: e.target.value })} className="px-3 py-2 rounded-xl border text-sm bg-white">
            <option value="Flight">Flight</option><option value="Train">Train</option><option value="Cab / Car">Cab / Car</option>
          </select>
          <input placeholder="Accommodation Details" value={travelForm.accommodation} onChange={(e) => setTravelForm({ ...travelForm, accommodation: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required type="number" placeholder="Estimated Expenses (USD)" value={travelForm.estimatedAmount} onChange={(e) => setTravelForm({ ...travelForm, estimatedAmount: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={uploading} onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const url = await uploadFile(f, "TRAVEL");
            if (url) setTravelForm((prev) => ({ ...prev, supportingDocName: url }));
          }} className="px-3 py-1.5 rounded-xl border text-xs" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Submit Travel Request</button>
      </form>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="p-3.5">Employee</th><th className="p-3.5">Destination</th><th className="p-3.5">Dates</th><th className="p-3.5">Client / Mode</th><th className="p-3.5">Est.</th><th className="p-3.5">Status</th><th className="p-3.5">Action</th></tr>
          </thead>
          <tbody className="divide-y">
            {(data.travelRequests || []).map((t: any) => (
              <tr key={t.id}>
                <td className="p-3.5">{t.employee?.firstName} {t.employee?.lastName}</td>
                <td className="p-3.5 font-medium">{t.destination}</td>
                <td className="p-3.5 text-xs">{t.startDate.slice(0, 10)} → {t.endDate.slice(0, 10)}</td>
                <td className="p-3.5 text-xs">{t.clientVisited || "-"} • {t.travelMode || "-"}</td>
                <td className="p-3.5">${t.estimatedAmount}</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs bg-slate-100">{t.status}</span></td>
                <td className="p-3.5 flex gap-2">
                  {isApprover && t.status === "PENDING" && (
                    <>
                      <button onClick={() => decide("TRAVEL", t.id, "APPROVED")} className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700">Approve</button>
                      <button onClick={() => decide("TRAVEL", t.id, "REJECTED")} className="text-xs px-2 py-1 rounded bg-red-50 text-red-700">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form onSubmit={submitClaim} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="font-semibold text-sm uppercase text-slate-500">2. Expense Claim Form</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required type="date" value={claimForm.expenseDate} onChange={(e) => setClaimForm({ ...claimForm, expenseDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <select value={claimForm.category} onChange={(e) => setClaimForm({ ...claimForm, category: e.target.value })} className="px-3 py-2 rounded-xl border text-sm bg-white">
            <option value="TRAVEL">Travel</option><option value="MEALS">Meals</option><option value="LODGING">Lodging</option><option value="INTERNET">Internet</option><option value="OTHER">Other</option>
          </select>
          <input required placeholder="Merchant (e.g., Delta Airlines)" value={claimForm.merchant} onChange={(e) => setClaimForm({ ...claimForm, merchant: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required placeholder="Expense Description" value={claimForm.description} onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Company / Client Details" value={claimForm.clientDetails} onChange={(e) => setClaimForm({ ...claimForm, clientDetails: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required type="number" placeholder="Amount (USD)" value={claimForm.amount} onChange={(e) => setClaimForm({ ...claimForm, amount: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={uploading} onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const url = await uploadFile(f, "EXPENSE");
            if (url) setClaimForm((prev) => ({ ...prev, receiptName: url }));
          }} className="px-3 py-1.5 rounded-xl border text-xs md:col-span-2" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Submit Expense Claim</button>
        </div>
      </form>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="p-3.5">Claim #</th><th className="p-3.5">Employee</th><th className="p-3.5">Amount</th><th className="p-3.5">Policy</th><th className="p-3.5">Status</th><th className="p-3.5">Action</th></tr>
          </thead>
          <tbody className="divide-y">
            {(data.expenseClaims || []).map((c: any) => (
              <tr key={c.id}>
                <td className="p-3.5 font-mono text-xs">{c.claimNumber}</td>
                <td className="p-3.5">{c.employee?.firstName} {c.employee?.lastName}</td>
                <td className="p-3.5 font-semibold">${c.totalAmount}</td>
                <td className="p-3.5 text-xs text-amber-600">{c.policyFlags || "OK"}</td>
                <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-xs bg-slate-100">{c.status}</span></td>
                <td className="p-3.5 flex gap-2">
                  {isApprover && c.status === "SUBMITTED" && <button onClick={() => decide("CLAIM", c.id, "MANAGER_APPROVED")} className="text-xs px-2 py-1 rounded bg-indigo-50 text-indigo-700">Approve</button>}
                  {isFinance && (c.status === "SUBMITTED" || c.status === "MANAGER_APPROVED") && <button onClick={() => decide("CLAIM", c.id, "PAID")} className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700">Mark Paid</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
