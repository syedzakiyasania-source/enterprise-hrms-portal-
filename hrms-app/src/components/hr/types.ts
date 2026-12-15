import {
  LayoutDashboard, Users, Calendar, Clock, FileText, Plane,
  Target, GraduationCap, Award, Network, LifeBuoy, UserCog,
  DollarSign, Home, CalendarCheck, BarChart3, ShieldAlert
} from "lucide-react";

export type TabId =
  | "overview" | "profile" | "employees" | "leave" | "compoff" | "wfh" | "attendance"
  | "payroll" | "tax" | "expense" | "performance" | "lms"
  | "engagement" | "org" | "tickets" | "reports" | "audit";

export const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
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
  { id: "reports", label: "Reports & Exports", icon: BarChart3 },
  { id: "audit", label: "Audit Logs", icon: ShieldAlert },
];
