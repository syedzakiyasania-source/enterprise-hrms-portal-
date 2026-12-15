"use client";
import { LogOut, Menu, X } from "lucide-react";
import { NAV_ITEMS, TabId } from "./types";

interface SidebarProps {
  user: { name: string; role: string };
  activeTab: TabId;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (v: boolean) => void;
  onSelectTab: (tab: TabId) => void;
  onLogout: () => void;
}

export function Sidebar({ user, activeTab, mobileMenuOpen, setMobileMenuOpen, onSelectTab, onLogout }: SidebarProps) {
  return (
    <>
      <div className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <span className="font-bold text-sm">Enterprise HRMS</span>
        <button aria-label="Toggle Menu" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <aside className={`${mobileMenuOpen ? "block" : "hidden"} md:block w-full md:w-64 bg-slate-900 text-slate-200 flex-shrink-0 flex flex-col`}>
        <div className="p-5 border-b border-slate-800 hidden md:block">
          <div className="font-bold text-white text-lg tracking-tight">Enterprise HRMS</div>
          <div className="text-xs text-slate-400 mt-0.5">{user.name} • {user.role}</div>
        </div>
        <nav aria-label="HRMS Modules" className="p-3 space-y-1 flex-1 overflow-y-auto">
          {NAV_ITEMS.filter((item) => item.id !== "audit" || ["SYS_ADMIN", "HR_ADMIN"].includes(user.role)).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { onSelectTab(item.id); setMobileMenuOpen(false); }}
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
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-red-400 hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
