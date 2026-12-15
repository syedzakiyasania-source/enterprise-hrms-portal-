"use client";
import { useState, useEffect, useCallback } from "react";
import { Download } from "lucide-react";

export function ReportsSection({ showToast }: { showToast: (m: string) => void }) {
  const [type, setType] = useState("EMPLOYEE");
  const [status, setStatus] = useState("");
  const [columns, setColumns] = useState<string[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type, ...(status ? { status } : {}) });
      const res = await fetch(`/api/reports?${params.toString()}`);
      const d = await res.json();
      if (res.ok) {
        setColumns(d.columns || []);
        setRows(d.rows || []);
      } else showToast(d.error || "Failed to load report");
    } finally {
      setLoading(false);
    }
  }, [type, status, showToast]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  function exportCsv(ext: "csv" | "xls") {
    if (rows.length === 0) return showToast("No rows to export");
    const header = columns.join(",");
    const body = rows.map((r) => columns.map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: ext === "csv" ? "text/csv" : "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `HRMS-${type}-Report.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${ext.toUpperCase()} report`);
  }

  function exportPdf() {
    if (rows.length === 0) return showToast("No rows to export");
    const win = window.open("", "_blank", "width=950,height=700");
    if (!win) return;
    const ths = columns.map((c) => `<th>${c}</th>`).join("");
    const trs = rows.map((r) => `<tr>${columns.map((c) => `<td>${r[c] ?? ""}</td>`).join("")}</tr>`).join("");
    win.document.write(`<html><head><title>HRMS ${type} Report</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:6px;text-align:left}th{background:#f1f5f9}</style></head><body><h2>Enterprise HRMS — ${type} Report</h2><p>Generated: ${new Date().toLocaleString()} | Total Records: ${rows.length}</p><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table><script>window.print();</script></body></html>`);
    win.document.close();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Reports &amp; Exports</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => exportCsv("csv")} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold flex items-center gap-1"><Download className="w-3.5 h-3.5" /> CSV</button>
          <button onClick={() => exportCsv("xls")} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Excel</button>
          <button onClick={exportPdf} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1"><Download className="w-3.5 h-3.5" /> PDF</button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-3 items-center">
        <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-xl border text-sm bg-white">
          <option value="EMPLOYEE">Employee Reports</option>
          <option value="ATTENDANCE">Attendance Reports</option>
          <option value="LEAVE">Leave Reports</option>
          <option value="PAYROLL">Payroll Reports</option>
          <option value="FINANCE">Finance / Expense Reports</option>
        </select>
        <input placeholder="Filter by status (e.g. PENDING, APPROVED)" value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border text-sm flex-1 min-w-[200px]" />
        <span className="text-xs text-slate-500 font-medium">Total Records: {rows.length}</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>{columns.map((c) => <th key={c} className="p-3.5">{c}</th>)}</tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={Math.max(1, columns.length)} className="p-6 text-center text-slate-400">Loading report...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={Math.max(1, columns.length)} className="p-6 text-center text-slate-400">No records found for this report.</td></tr>
            ) : rows.map((r, i) => (
              <tr key={i} className="hover:bg-slate-50">
                {columns.map((c) => <td key={c} className="p-3.5 text-xs">{String(r[c] ?? "-")}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
