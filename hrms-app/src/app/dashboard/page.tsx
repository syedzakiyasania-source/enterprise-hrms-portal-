"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, Calendar, Clock, FileText, Plane,
  Target, GraduationCap, Award, Network, LifeBuoy, LogOut,
  CheckCircle2, MapPin, Camera, Send, Plus, RefreshCw, Menu, X, Bot, Sparkles, UserCog, DollarSign, Home, CalendarCheck
} from "lucide-react";

type TabId =
  | "overview" | "profile" | "employees" | "leave" | "compoff" | "wfh" | "attendance"
  | "payroll" | "tax" | "expense" | "performance" | "lms"
  | "engagement" | "org" | "tickets";

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Employee Portal", icon: LayoutDashboard },
  { id: "profile", label: "My Profile", icon: UserCog },
  { id: "employees", label: "Employees & Onboarding", icon: Users },
  { id: "leave", label: "Leave Application", icon: Calendar },
  { id: "compoff", label: "Comp-Off Application", icon: CalendarCheck },
  { id: "wfh", label: "Work From Home (WFH)", icon: Home },
  { id: "attendance", label: "Attendance & Shifts", icon: Clock },
  { id: "payroll", label: "Payroll & Payslips", icon: DollarSign },
  { id: "tax", label: "Tax & Salary Docs", icon: FileText },
  { id: "expense", label: "Travel & Expenses", icon: Plane },
  { id: "performance", label: "Performance & OKRs", icon: Target },
  { id: "lms", label: "Learning (LMS)", icon: GraduationCap },
  { id: "engagement", label: "Engagement & eNPS", icon: Award },
  { id: "org", label: "Directory & Org Chart", icon: Network },
  { id: "tickets", label: "Service Desk (Tickets)", icon: LifeBuoy },
];

export default function DashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [employee, setEmployee] = useState<any>(null);
  const [toast, setToast] = useState<string>("");

  // Module states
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
      {/* Mobile Header */}
      <div className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <span className="font-bold text-sm">Enterprise HRMS</span>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`${mobileMenuOpen ? "block" : "hidden"} md:block w-full md:w-64 bg-slate-900 text-slate-200 flex-shrink-0 flex flex-col`}>
        <div className="p-5 border-b border-slate-800 hidden md:block">
          <div className="font-bold text-white text-lg tracking-tight">Enterprise HRMS</div>
          <div className="text-xs text-slate-400 mt-0.5">{user.name} • {user.role}</div>
        </div>
        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-red-400 hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        )}

        {activeTab === "overview" && (
          <OverviewSection employee={employee} user={user} summaryData={summaryData} onNavigate={setActiveTab} />
        )}
        {activeTab === "profile" && (
          <ProfileSection employee={employee} showToast={showToast} />
        )}
        {activeTab === "employees" && (
          <EmployeesSection employees={employeesData} user={user} onRefresh={() => loadTab("employees")} showToast={showToast} />
        )}
        {activeTab === "leave" && (
          <LeaveSection data={leaveData} user={user} onRefresh={() => loadTab("leave")} showToast={showToast} />
        )}
        {activeTab === "compoff" && (
          <CompOffSection data={leaveData} user={user} onRefresh={() => loadTab("compoff")} showToast={showToast} />
        )}
        {activeTab === "wfh" && (
          <WfhSection data={leaveData} user={user} onRefresh={() => loadTab("wfh")} showToast={showToast} />
        )}
        {activeTab === "attendance" && (
          <AttendanceSection data={attData} user={user} onRefresh={() => loadTab("attendance")} showToast={showToast} />
        )}
        {activeTab === "payroll" && (
          <PayrollSection data={payrollData} employees={orgData.employees || []} user={user} onRefresh={() => loadTab("payroll")} showToast={showToast} />
        )}
        {activeTab === "tax" && (
          <TaxSection data={taxData} user={user} onRefresh={() => loadTab("tax")} showToast={showToast} />
        )}
        {activeTab === "expense" && (
          <ExpenseSection data={expData} user={user} onRefresh={() => loadTab("expense")} showToast={showToast} />
        )}
        {activeTab === "performance" && (
          <PerformanceSection data={perfData} onRefresh={() => loadTab("performance")} showToast={showToast} />
        )}
        {activeTab === "lms" && (
          <LmsSection data={lmsData} user={user} onRefresh={() => loadTab("lms")} showToast={showToast} />
        )}
        {activeTab === "engagement" && (
          <EngagementSection data={engData} employees={orgData.employees || []} onRefresh={() => loadTab("engagement")} showToast={showToast} />
        )}
        {activeTab === "org" && <OrgSection data={orgData} />}
        {activeTab === "tickets" && (
          <TicketsSection tickets={tickets} user={user} onRefresh={() => loadTab("tickets")} showToast={showToast} />
        )}
      </main>
      <AiAssistantWidget />
    </div>
  );
}

/* ==================== 1. OVERVIEW / EMPLOYEE PORTAL ==================== */
function OverviewSection({ employee, user, summaryData, onNavigate }: any) {
  const totalLeave = summaryData?.availableLeave || 0;
  const recentPunches = summaryData?.recentPunches || 0;
  const openTickets = summaryData?.openTickets || 0;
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-3">Quick Self-Service Actions</h2>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => onNavigate("attendance")} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700">Check In / Out</button>
            <button onClick={() => onNavigate("leave")} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200">Apply for Leave / WFH</button>
            <button onClick={() => onNavigate("expense")} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200">Submit Expense Claim</button>
            <button onClick={() => onNavigate("tickets")} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200">Raise HR/IT/Finance Ticket</button>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-3">Announcements &amp; Celebrations</h2>
          <div className="space-y-2 text-sm">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-900">🎉 <strong>Work Anniversary:</strong> Sarah Jenkins — 3 Years at Acme Corp!</div>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-900">📢 <strong>Q4 eNPS Pulse:</strong> Share your anonymous feedback in the Engagement tab.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== MY PROFILE (BANK, DEPENDENTS, EMERGENCY) ==================== */
function ProfileSection({ employee, showToast }: any) {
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

/* ==================== 2. EMPLOYEES & ONBOARDING ==================== */
function EmployeesSection({ employees, user, onRefresh, showToast }: any) {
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
    } else {
      showToast(d.error || "Failed to create employee");
    }
  }

  async function resendInvite(id: string) {
    const res = await fetch(`/api/employees/${id}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Admin resent activation link" }),
    });
    if (res.ok) {
      showToast("Activation email resent (prior tokens invalidated)");
      onRefresh();
    }
  }

  async function updateDesignation(id: string, designation: string) {
    const res = await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ designation }),
    });
    if (res.ok) {
      showToast("Designation updated");
      onRefresh();
    } else {
      showToast("Failed to update designation");
    }
  }

  async function updateRole(id: string, role: string) {
    const res = await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      showToast("Role updated");
      onRefresh();
    } else {
      showToast("Failed to update role");
    }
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
              <th className="p-3.5">Emp #</th>
              <th className="p-3.5">Name</th>
              <th className="p-3.5">Designation</th>
              {isAdmin && <th className="p-3.5">Role</th>}
              <th className="p-3.5">Department</th>
              <th className="p-3.5">Status</th>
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
                    <input
                      defaultValue={emp.designation}
                      onBlur={(e) => {
                        if (e.target.value && e.target.value !== emp.designation) {
                          updateDesignation(emp.id, e.target.value);
                        }
                      }}
                      className="px-2 py-1 rounded-lg border border-slate-200 text-xs w-44"
                    />
                  ) : (
                    emp.designation
                  )}
                </td>
                {isAdmin && (
                  <td className="p-3.5">
                    <select
                      defaultValue={emp.user?.role || "EMPLOYEE"}
                      onChange={(e) => updateRole(emp.id, e.target.value)}
                      className="px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="EMPLOYEE">EMPLOYEE</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="HR_ADMIN">HR_ADMIN</option>
                      <option value="FINANCE_ADMIN">FINANCE_ADMIN</option>
                      <option value="IT_ADMIN">IT_ADMIN</option>
                      <option value="LMS_ADMIN">LMS_ADMIN</option>
                      <option value="SYS_ADMIN">SYS_ADMIN</option>
                    </select>
                  </td>
                )}
                <td className="p-3.5">{emp.department?.name}</td>
                <td className="p-3.5">
                  {emp.employmentStatus ? (
                    <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-700 font-medium">{emp.employmentStatus}</span>
                  ) : (
                    <span className="text-xs text-slate-400">Restricted</span>
                  )}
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

/* ==================== 3. LEAVE, COMP-OFF & WFH ==================== */
function LeaveSection({ data, user, onRefresh, showToast }: any) {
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
      <h1 className="text-2xl font-bold">Leave, Holiday Calendar, Comp-Off &amp; WFH</h1>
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
            {(data.requests || []).map((r: any) => (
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

/* ==================== 4. ATTENDANCE & SHIFTS ==================== */
function AttendanceSection({ data, onRefresh, showToast }: any) {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);

  function captureLocation() {
    if (!navigator.geolocation) return showToast("Geolocation not supported");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        showToast("Location captured");
      },
      () => {
        setCoords({ lat: 40.7484, lon: -73.9857 }); // Fallback NYC HQ
        showToast("Using HQ demo coordinates");
      }
    );
  }

  async function punch(eventType: "CHECK_IN" | "CHECK_OUT") {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType, latitude: coords?.lat ?? 40.7484, longitude: coords?.lon ?? -73.9857, accuracyM: 15 }),
    });
    if (res.ok) {
      showToast(`${eventType.replace("_", " ")} recorded with geofence check`);
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Attendance, Geo-Fencing &amp; Shifts</h1>
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-3">
        <button onClick={captureLocation} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium flex items-center gap-2">
          <MapPin className="w-4 h-4 text-indigo-600" /> {coords ? `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}` : "Capture GPS"}
        </button>
        <button onClick={() => punch("CHECK_IN")} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold flex items-center gap-2">
          <Camera className="w-4 h-4" /> Check In
        </button>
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

/* ==================== 5. TAX & SALARY DOCUMENTS ==================== */
function TaxSection({ data, onRefresh, showToast }: any) {
  const [component, setComponent] = useState("80C / 401k");
  const [amount, setAmount] = useState("15000");

  async function submitDecl(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ component, amount }),
    });
    if (res.ok) {
      showToast("Tax declaration submitted");
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Taxation &amp; Salary Documents</h1>
        <p className="text-xs text-slate-500">Tax computation worksheets, annual statements, and CTC/salary documents (payroll execution excluded).</p>
      </div>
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

/* ==================== 6. TRAVEL & EXPENSES ==================== */
function ExpenseSection({ data, user, onRefresh, showToast }: any) {
  const isApprover = ["MANAGER", "FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const isFinance = ["FINANCE_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [travelForm, setTravelForm] = useState({
    destination: "", startDate: "", endDate: "", purpose: "",
    clientVisited: "", travelMode: "Flight", accommodation: "", estimatedAmount: "", supportingDocName: "",
  });
  const [claimForm, setClaimForm] = useState({
    expenseDate: "", category: "TRAVEL", merchant: "", description: "", clientDetails: "", amount: "", receiptName: "",
  });

  async function submitTravel(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/expense", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TRAVEL", ...travelForm }),
    });
    if (res.ok) {
      showToast("Travel requisition submitted");
      setTravelForm({ destination: "", startDate: "", endDate: "", purpose: "", clientVisited: "", travelMode: "Flight", accommodation: "", estimatedAmount: "", supportingDocName: "" });
      onRefresh();
    } else showToast("Failed to submit travel requisition");
  }

  async function submitClaim(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/expense", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(claimForm),
    });
    if (res.ok) {
      showToast("Expense claim submitted");
      setClaimForm({ expenseDate: "", category: "TRAVEL", merchant: "", description: "", clientDetails: "", amount: "", receiptName: "" });
      onRefresh();
    } else showToast("Failed to submit expense claim");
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

      {/* Travel Requisition Form */}
      <form onSubmit={submitTravel} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="font-semibold text-sm uppercase text-slate-500">1. Travel Requisition Form</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required placeholder="Destination & Location" value={travelForm.destination} onChange={(e) => setTravelForm({ ...travelForm, destination: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required type="date" title="Travel Date" value={travelForm.startDate} onChange={(e) => setTravelForm({ ...travelForm, startDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required type="date" title="Return Date" value={travelForm.endDate} onChange={(e) => setTravelForm({ ...travelForm, endDate: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required placeholder="Purpose of Travel" value={travelForm.purpose} onChange={(e) => setTravelForm({ ...travelForm, purpose: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Company / Client Visited" value={travelForm.clientVisited} onChange={(e) => setTravelForm({ ...travelForm, clientVisited: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <select value={travelForm.travelMode} onChange={(e) => setTravelForm({ ...travelForm, travelMode: e.target.value })} className="px-3 py-2 rounded-xl border text-sm bg-white">
            <option value="Flight">Flight</option><option value="Train">Train</option><option value="Cab / Car">Cab / Car</option>
          </select>
          <input placeholder="Accommodation Details" value={travelForm.accommodation} onChange={(e) => setTravelForm({ ...travelForm, accommodation: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input required type="number" placeholder="Estimated Expenses (USD)" value={travelForm.estimatedAmount} onChange={(e) => setTravelForm({ ...travelForm, estimatedAmount: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setTravelForm({ ...travelForm, supportingDocName: e.target.files?.[0]?.name || "" })} className="px-3 py-1.5 rounded-xl border text-xs" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Submit Travel Request</button>
      </form>

      {/* Travel History */}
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

      {/* Expense Claim Form */}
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
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setClaimForm({ ...claimForm, receiptName: e.target.files?.[0]?.name || "" })} className="px-3 py-1.5 rounded-xl border text-xs md:col-span-2" />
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
                  {isApprover && c.status === "SUBMITTED" && (
                    <button onClick={() => decide("CLAIM", c.id, "MANAGER_APPROVED")} className="text-xs px-2 py-1 rounded bg-indigo-50 text-indigo-700">Approve</button>
                  )}
                  {isFinance && (c.status === "SUBMITTED" || c.status === "MANAGER_APPROVED") && (
                    <button onClick={() => decide("CLAIM", c.id, "PAID")} className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700">Mark Paid</button>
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

/* ==================== 7. PERFORMANCE & OKRs ==================== */
function PerformanceSection({ data, onRefresh, showToast }: any) {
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
            <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
              <div className="bg-indigo-600 h-2" style={{ width: `${o.progress}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== 8. LEARNING MANAGEMENT (LMS) ==================== */
function LmsSection({ data, onRefresh, showToast }: any) {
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
                    {enr.status !== "COMPLETED" && (
                      <button onClick={() => complete(enr.id)} className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600 text-white">Mark Complete</button>
                    )}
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

/* ==================== 9. ENGAGEMENT & eNPS ==================== */
function EngagementSection({ data, employees, onRefresh, showToast }: any) {
  const [toEmployeeId, setToEmployeeId] = useState("");
  const [message, setMessage] = useState("");

  async function sendRecognition(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/engagement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toEmployeeId: toEmployeeId || employees[0]?.id, badgeId: data.badges?.[0]?.id, message }),
    });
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

/* ==================== 10. ORGANIZATION DIRECTORY & CHART ==================== */
function OrgSection({ data }: any) {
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

/* ==================== 11. SERVICE DESK (TICKETS) ==================== */
function TicketsSection({ tickets, onRefresh, showToast }: any) {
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

/* ==================== AI ASSISTANT WIDGET ==================== */
function AiAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "Hi! Ask me about your leave balance, holidays, tax docs, or IT/HR tickets." },
  ]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = input;
    setMessages((m) => [...m, { role: "user", text: userMsg }]);
    setInput("");
    const res = await fetch("/api/ai-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userMsg }),
    });
    const d = await res.json();
    setMessages((m) => [...m, { role: "bot", text: d.reply || "Sorry, I could not process that." }]);
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="bg-indigo-600 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm"><Sparkles className="w-4 h-4" /> HRMS AI Assistant</div>
            <button onClick={() => setOpen(false)}><X className="w-4 h-4" /></button>
          </div>
          <div className="p-3 h-64 overflow-y-auto space-y-2 text-xs bg-slate-50">
            {messages.map((m, i) => (
              <div key={i} className={`p-2.5 rounded-xl max-w-[85%] ${m.role === "user" ? "bg-indigo-600 text-white ml-auto" : "bg-white border text-slate-800"}`}>
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={send} className="p-2 border-t flex gap-2 bg-white">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask HR, IT, Finance..." className="flex-1 px-3 py-1.5 rounded-xl border text-xs" />
            <button type="submit" className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Send</button>
          </form>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl flex items-center justify-center">
          <Bot className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}

/* ==================== PAYROLL & PAYSLIPS ==================== */
function PayrollSection({ data, employees, user, onRefresh, showToast }: any) {
  const isAdmin = ["FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [form, setForm] = useState({
    employeeId: "",
    basicSalary: "5000",
    hra: "2000",
    allowances: "1000",
    otherEarnings: "0",
    pfDeduction: "600",
    professionalTax: "200",
    tds: "700",
    otherDeductions: "0",
  });

  async function saveStructure(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/payroll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "STRUCTURE", ...form, employeeId: form.employeeId || employees[0]?.id }),
    });
    if (res.ok) { showToast("Salary structure saved!"); onRefresh(); }
    else showToast("Failed to save salary structure");
  }

  async function processPayroll() {
    const res = await fetch("/api/payroll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "RUN", month }),
    });
    const d = await res.json();
    if (res.ok) { showToast(`Processed payroll for ${d.processedCount} employee(s)`); onRefresh(); }
    else showToast(d.error || "Failed to process payroll");
  }

  function downloadPayslipPdf(run: any) {
    const win = window.open("", "_blank", "width=800,height=700");
    if (!win) return;
    win.document.write(`
      <html><head><title>Payslip - ${run.month}</title>
      <style>body{font-family:Arial,sans-serif;padding:32px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}</style>
      </head><body>
      <h2>Enterprise HRMS — Official Payslip (${run.month})</h2>
      <p><strong>Employee:</strong> ${run.employee?.firstName} ${run.employee?.lastName} (${run.employee?.employeeNumber})<br/>
      <strong>Designation:</strong> ${run.employee?.designation}</p>
      <table>
        <tr><th>Earnings</th><th>Amount</th><th>Deductions</th><th>Amount</th></tr>
        <tr><td>Basic Salary</td><td>$${run.basicSalary.toLocaleString()}</td><td>PF</td><td>$${run.pfDeduction.toLocaleString()}</td></tr>
        <tr><td>HRA</td><td>$${run.hra.toLocaleString()}</td><td>Professional Tax</td><td>$${run.professionalTax.toLocaleString()}</td></tr>
        <tr><td>Allowances</td><td>$${run.allowances.toLocaleString()}</td><td>TDS</td><td>$${run.tds.toLocaleString()}</td></tr>
        <tr><td>Other Earnings</td><td>$${run.otherEarnings.toLocaleString()}</td><td>Other Deductions</td><td>$${run.otherDeductions.toLocaleString()}</td></tr>
        <tr><th>Gross Salary</th><th>$${run.grossSalary.toLocaleString()}</th><th>Total Deductions</th><th>$${run.totalDeductions.toLocaleString()}</th></tr>
      </table>
      <h3>Net Salary Payable: $${run.netSalary.toLocaleString()}</h3>
      <script>window.print();</script></body></html>
    `);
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

/* ==================== COMP-OFF APPLICATION ==================== */
function CompOffSection({ data, user, onRefresh, showToast }: any) {
  const isApprover = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [form, setForm] = useState({ earnedDate: "", days: "1", reason: "" });
  const approvedDays = (data.compOffs || []).filter((c: any) => c.status === "APPROVED").reduce((s: number, c: any) => s + c.days, 0);

  async function submitCompOff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "COMP_OFF", ...form }),
    });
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
            {(data.compOffs || []).map((c: any) => (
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

/* ==================== WORK FROM HOME (WFH) APPLICATION ==================== */
function WfhSection({ data, user, onRefresh, showToast }: any) {
  const isApprover = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.role);
  const [form, setForm] = useState({ startDate: "", endDate: "", workLocation: "Home", reason: "" });

  async function submitWfh(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "WFH", ...form }),
    });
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
            {(data.wfhRequests || []).map((w: any) => (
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
