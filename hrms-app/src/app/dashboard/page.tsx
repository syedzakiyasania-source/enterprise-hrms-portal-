"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { TabId } from "@/components/hr/types";
import { Sidebar } from "@/components/hr/Sidebar";
import { AiAssistantWidget } from "@/components/hr/AiAssistantWidget";
import { OverviewSection } from "@/components/hr/OverviewSection";
import { ProfileSection } from "@/components/hr/ProfileSection";
import { EmployeesSection } from "@/components/hr/EmployeesSection";
import { LeaveSection, CompOffSection, WfhSection } from "@/components/hr/LeaveModules";
import { AttendanceSection, PayrollSection, TaxSection, ExpenseSection } from "@/components/hr/OperationsModules";
import { PerformanceSection, LmsSection, EngagementSection, OrgSection, TicketsSection } from "@/components/hr/TalentAndDeskModules";
import { ReportsSection } from "@/components/hr/ReportsSection";
import { AuditLogsSection } from "@/components/hr/AuditLogsSection";

export default function DashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [employee, setEmployee] = useState<any>(null);
  const [toast, setToast] = useState<string>("");

  const [employeesData, setEmployeesData] = useState<any[]>([]);
  const [summaryData, setSummaryData] = useState({ availableLeave: 0, recentPunches: 0, openTickets: 0 });
  const [leaveData, setLeaveData] = useState<any>({ balances: [], leaveTypes: [], holidays: [], requests: [], compOffs: [], wfhRequests: [] });
  const [attData, setAttData] = useState<any>({ events: [], shifts: [], geofences: [], regularizations: [] });
  const [payrollData, setPayrollData] = useState<any>({ structures: [], runs: [], summary: { totalGross: 0, totalNet: 0, totalDeductions: 0, count: 0 } });
  const [taxData, setTaxData] = useState<any>({ declarations: [], computations: [], statements: [], salaryDocs: [] });
  const [expData, setExpData] = useState<any>({ travelRequests: [], expenseClaims: [] });
  const [perfData, setPerfData] = useState<any>({ cycles: [], objectives: [], feedbacks: [], reviews: [] });
  const [lmsData, setLmsData] = useState<any>({ courses: [], enrollments: [], certificates: [] });
  const [engData, setEngData] = useState<any>({ badges: [], recognitions: [], rewards: [], surveys: [] });
  const [orgData, setOrgData] = useState<any>({ employees: [], departments: [], locations: [] });
  const [tickets, setTickets] = useState<any[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadTab = useCallback(async (tab: TabId) => {
    const map: Record<TabId, () => Promise<void>> = {
      overview: async () => {
        const s = await fetch("/api/dashboard/summary").then((r) => r.json());
        if (!s.error) setSummaryData(s);
      },
      profile: async () => {},
      employees: async () => {
        const d = await fetch("/api/employees").then((r) => r.json());
        setEmployeesData(d.employees || []);
      },
      leave: async () => setLeaveData(await fetch("/api/leave").then((r) => r.json())),
      compoff: async () => setLeaveData(await fetch("/api/leave").then((r) => r.json())),
      wfh: async () => setLeaveData(await fetch("/api/leave").then((r) => r.json())),
      attendance: async () => setAttData(await fetch("/api/attendance").then((r) => r.json())),
      payroll: async () => {
        const [p, o] = await Promise.all([
          fetch("/api/payroll").then((r) => r.json()),
          fetch("/api/org").then((r) => r.json()),
        ]);
        setPayrollData(p);
        setOrgData(o);
      },
      tax: async () => setTaxData(await fetch("/api/tax").then((r) => r.json())),
      expense: async () => setExpData(await fetch("/api/expense").then((r) => r.json())),
      performance: async () => setPerfData(await fetch("/api/performance").then((r) => r.json())),
      lms: async () => setLmsData(await fetch("/api/lms").then((r) => r.json())),
      engagement: async () => {
        const [e, o] = await Promise.all([
          fetch("/api/engagement").then((r) => r.json()),
          fetch("/api/org").then((r) => r.json()),
        ]);
        setEngData(e);
        setOrgData(o);
      },
      org: async () => setOrgData(await fetch("/api/org").then((r) => r.json())),
      tickets: async () => {
        const d = await fetch("/api/tickets").then((r) => r.json());
        setTickets(d.tickets || []);
      },
      reports: async () => {},
      audit: async () => {},
    };
    await map[tab]();
  }, []);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => {
        if (!r.ok) throw new Error("Unauthenticated");
        return r.json();
      }),
      fetch("/api/dashboard/summary").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([me, summary]) => {
        setUser(me.user);
        setEmployee(me.employee);
        if (summary && !summary.error) setSummaryData(summary);
      })
      .catch(() => router.push("/"));
  }, [router]);

  useEffect(() => {
    if (user && activeTab !== "overview") loadTab(activeTab);
  }, [activeTab, user, loadTab]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 md:p-10 animate-pulse space-y-6">
        <div className="h-8 w-64 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200" />)}
        </div>
        <div className="h-48 bg-white rounded-2xl border border-slate-200" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-900">
      <Sidebar
        user={user}
        activeTab={activeTab}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
      />

      <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        )}

        {activeTab === "overview" && <OverviewSection employee={employee} user={user} summaryData={summaryData} onNavigate={setActiveTab} />}
        {activeTab === "profile" && <ProfileSection employee={employee} showToast={showToast} />}
        {activeTab === "employees" && <EmployeesSection employees={employeesData} user={user} onRefresh={() => loadTab("employees")} showToast={showToast} />}
        {activeTab === "leave" && <LeaveSection data={leaveData} user={user} onRefresh={() => loadTab("leave")} showToast={showToast} />}
        {activeTab === "compoff" && <CompOffSection data={leaveData} user={user} onRefresh={() => loadTab("compoff")} showToast={showToast} />}
        {activeTab === "wfh" && <WfhSection data={leaveData} user={user} onRefresh={() => loadTab("wfh")} showToast={showToast} />}
        {activeTab === "attendance" && <AttendanceSection data={attData} onRefresh={() => loadTab("attendance")} showToast={showToast} />}
        {activeTab === "payroll" && <PayrollSection data={payrollData} employees={orgData.employees || []} user={user} onRefresh={() => loadTab("payroll")} showToast={showToast} />}
        {activeTab === "tax" && <TaxSection data={taxData} onRefresh={() => loadTab("tax")} showToast={showToast} />}
        {activeTab === "expense" && <ExpenseSection data={expData} user={user} onRefresh={() => loadTab("expense")} showToast={showToast} />}
        {activeTab === "performance" && <PerformanceSection data={perfData} onRefresh={() => loadTab("performance")} showToast={showToast} />}
        {activeTab === "lms" && <LmsSection data={lmsData} onRefresh={() => loadTab("lms")} showToast={showToast} />}
        {activeTab === "engagement" && <EngagementSection data={engData} employees={orgData.employees || []} onRefresh={() => loadTab("engagement")} showToast={showToast} />}
        {activeTab === "org" && <OrgSection data={orgData} />}
        {activeTab === "tickets" && <TicketsSection tickets={tickets} onRefresh={() => loadTab("tickets")} showToast={showToast} />}
        {activeTab === "reports" && <ReportsSection showToast={showToast} />}
        {activeTab === "audit" && <AuditLogsSection showToast={showToast} />}
      </main>
      <AiAssistantWidget />
    </div>
  );
}
