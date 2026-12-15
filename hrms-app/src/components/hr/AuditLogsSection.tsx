"use client";
import { useState, useEffect, useCallback } from "react";
import { Download } from "lucide-react";

export function AuditLogsSection({ showToast }: { showToast: (m: string) => void }) {
  const [events, setEvents] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [loading, setLoading] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        ...(actor ? { actor } : {}),
        ...(action ? { action } : {}),
        ...(entityType ? { entityType } : {}),
      });
      const res = await fetch(`/api/audit?${params.toString()}`);
      const d = await res.json();
      if (res.ok) {
        setEvents(d.events || []);
        setTotal(d.total || 0);
      } else showToast(d.error?.message || "Access denied");
    } finally {
      setLoading(false);
    }
  }, [page, actor, action, entityType, showToast]);

  useEffect(() => { loadLogs(); }, [loadLogs]);

  function exportCsv() {
    if (events.length === 0) return showToast("No audit events to export");
    const header = "CorrelationID,ActorEmail,Action,Module,EntityID,Timestamp";
    const body = events
      .map((e) => `"${e.correlationId}","${e.actorEmail}","${e.action}","${e.entityType}","${e.entityId}","${e.occurredAt}"`)
      .join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `HRMS-Audit-Logs-Page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported audit logs CSV");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">System Audit Logs</h1>
        <button onClick={exportCsv} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
        <input placeholder="Filter by Actor Email" value={actor} onChange={(e) => { setActor(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border text-xs" />
        <input placeholder="Filter by Action (e.g. LOGIN)" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border text-xs" />
        <input placeholder="Filter by Module (e.g. Employee)" value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border text-xs" />
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Total: {total}</span>
          <div className="flex gap-1">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-2 py-1 rounded border disabled:opacity-40">Prev</button>
            <button disabled={events.length < 50} onClick={() => setPage((p) => p + 1)} className="px-2 py-1 rounded border disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b uppercase text-slate-500">
            <tr><th className="p-3">Timestamp</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Module</th><th className="p-3">Entity ID</th></tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-slate-400">Loading audit logs...</td></tr>
            ) : events.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-slate-400">No audit events found.</td></tr>
            ) : events.map((ev: any) => (
              <tr key={ev.id} className="hover:bg-slate-50">
                <td className="p-3 font-mono">{new Date(ev.occurredAt).toLocaleString()}</td>
                <td className="p-3">{ev.actorEmail}</td>
                <td className="p-3 font-semibold text-indigo-700">{ev.action}</td>
                <td className="p-3">{ev.entityType}</td>
                <td className="p-3 font-mono text-slate-500">{ev.entityId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
