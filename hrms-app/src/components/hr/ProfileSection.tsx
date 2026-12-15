"use client";
import { useState } from "react";

export function ProfileSection({ employee, showToast }: { employee: any; showToast: (m: string) => void }) {
  const [bank, setBank] = useState(() => {
    try { return employee?.bankDetailsJson ? JSON.parse(employee.bankDetailsJson) : { accountHolder: "", bankName: "", accountNumber: "", ifscCode: "", branchName: "", accountType: "SAVINGS" }; }
    catch { return { accountHolder: "", bankName: "", accountNumber: "", ifscCode: "", branchName: "", accountType: "SAVINGS" }; }
  });
  const [dependents, setDependents] = useState<any[]>(() => {
    try { return employee?.dependentsJson ? JSON.parse(employee.dependentsJson) : []; }
    catch { return []; }
  });
  const [emergency, setEmergency] = useState(() => {
    try { return employee?.emergencyContactJson ? JSON.parse(employee.emergencyContactJson) : { name: "", relationship: "", primaryPhone: "", altPhone: "", address: "" }; }
    catch { return { name: "", relationship: "", primaryPhone: "", altPhone: "", address: "" }; }
  });

  async function saveProfileDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!employee?.id) return;
    const res = await fetch(`/api/employees/${employee.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bankDetails: bank, dependents, emergencyContactInfo: emergency }),
    });
    if (res.ok) showToast("Bank, Dependents & Emergency Contact details saved!");
    else showToast("Failed to save profile details");
  }

  if (!employee?.id) {
    return <div className="bg-white p-6 rounded-2xl border text-sm text-slate-500">No employee profile linked to this account.</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Profile</h1>
      <form onSubmit={saveProfileDetails} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Bank, Dependents &amp; Emergency Contact</h2>
          <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">Save Details</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-3 text-xs font-bold uppercase text-slate-500">1. Bank Details</div>
          <input placeholder="Account Holder Name" value={bank.accountHolder} onChange={(e) => setBank({ ...bank, accountHolder: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Bank Name" value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Account Number" value={bank.accountNumber} onChange={(e) => setBank({ ...bank, accountNumber: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="IFSC Code" value={bank.ifscCode} onChange={(e) => setBank({ ...bank, ifscCode: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Branch Name" value={bank.branchName} onChange={(e) => setBank({ ...bank, branchName: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <select value={bank.accountType} onChange={(e) => setBank({ ...bank, accountType: e.target.value })} className="px-3 py-2 rounded-xl border text-sm bg-white">
            <option value="SAVINGS">Savings</option><option value="CHECKING">Checking</option><option value="SALARY">Salary</option>
          </select>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">2. Dependents&apos; Details</span>
            <button type="button" onClick={() => setDependents([...dependents, { name: "", relationship: "", dob: "", phone: "", address: "" }])} className="text-xs px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-medium">+ Add Dependent</button>
          </div>
          {dependents.map((dep, idx) => (
            <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-2 p-3 rounded-xl bg-slate-50 border">
              <input placeholder="Dependent Name" value={dep.name} onChange={(e) => { const next = [...dependents]; next[idx].name = e.target.value; setDependents(next); }} className="px-2.5 py-1.5 rounded-lg border text-xs bg-white" />
              <input placeholder="Relationship" value={dep.relationship} onChange={(e) => { const next = [...dependents]; next[idx].relationship = e.target.value; setDependents(next); }} className="px-2.5 py-1.5 rounded-lg border text-xs bg-white" />
              <input type="date" value={dep.dob} onChange={(e) => { const next = [...dependents]; next[idx].dob = e.target.value; setDependents(next); }} className="px-2.5 py-1.5 rounded-lg border text-xs bg-white" />
              <input placeholder="Contact Number" value={dep.phone} onChange={(e) => { const next = [...dependents]; next[idx].phone = e.target.value; setDependents(next); }} className="px-2.5 py-1.5 rounded-lg border text-xs bg-white" />
              <div className="flex gap-1">
                <input placeholder="Address" value={dep.address} onChange={(e) => { const next = [...dependents]; next[idx].address = e.target.value; setDependents(next); }} className="px-2.5 py-1.5 rounded-lg border text-xs bg-white flex-1" />
                <button type="button" onClick={() => setDependents(dependents.filter((_, i) => i !== idx))} className="px-2 text-xs text-red-600">✕</button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-3 text-xs font-bold uppercase text-slate-500">3. Emergency Contact Information</div>
          <input placeholder="Contact Person Name" value={emergency.name} onChange={(e) => setEmergency({ ...emergency, name: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Relationship" value={emergency.relationship} onChange={(e) => setEmergency({ ...emergency, relationship: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Primary Contact Number" value={emergency.primaryPhone} onChange={(e) => setEmergency({ ...emergency, primaryPhone: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Alternate Contact Number" value={emergency.altPhone} onChange={(e) => setEmergency({ ...emergency, altPhone: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Address" value={emergency.address} onChange={(e) => setEmergency({ ...emergency, address: e.target.value })} className="px-3 py-2 rounded-xl border text-sm md:col-span-2" />
        </div>
      </form>
    </div>
  );
}
