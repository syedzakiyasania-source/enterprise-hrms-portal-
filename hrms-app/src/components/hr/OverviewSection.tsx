"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { TabId } from "./types";

export function OverviewSection({
  employee,
  user,
  summaryData,
  onNavigate,
}: {
  employee: any;
  user: any;
  summaryData: { availableLeave: number; recentPunches: number; openTickets: number };
  onNavigate: (tab: TabId) => void;
}) {
  const totalLeave = summaryData?.availableLeave || 0;
  const recentPunches = summaryData?.recentPunches || 0;
  const openTickets = summaryData?.openTickets || 0;

  const chartData = [
    { metric: "Leave Days", value: totalLeave },
    { metric: "Punches", value: recentPunches },
    { metric: "Open Tickets", value: openTickets },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user.name}</h1>
        <p className="text-sm text-slate-500">
          {employee?.designation} • {employee?.department?.name} • {employee?.location?.name}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Available Leave</div>
          <div className="text-3xl font-bold text-indigo-600 mt-1">{totalLeave} <span className="text-sm font-normal text-slate-500">days</span></div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Recent Punches</div>
          <div className="text-3xl font-bold text-emerald-600 mt-1">{recentPunches}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Open Tickets</div>
          <div className="text-3xl font-bold text-amber-600 mt-1">{openTickets}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Employee ID</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{employee?.employeeNumber || "N/A"}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-1">
          <h2 className="font-semibold text-slate-900 mb-3">Activity Overview</h2>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-3">Quick Self-Service Actions</h2>
          <div className="flex flex-wrap gap-2.5">
            <button onClick={() => onNavigate("attendance")} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700">Check In / Out</button>
            <button onClick={() => onNavigate("leave")} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200">Apply for Leave</button>
            <button onClick={() => onNavigate("expense")} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200">Submit Expense Claim</button>
            <button onClick={() => onNavigate("tickets")} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200">Raise Ticket</button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-3">Announcements &amp; Celebrations</h2>
          <div className="space-y-2 text-sm">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-900">🎉 <strong>Work Anniversary:</strong> Sarah Jenkins — 3 Years at Acme Corp!</div>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-900">📢 <strong>Q4 eNPS Pulse:</strong> Share your anonymous feedback in Engagement.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
