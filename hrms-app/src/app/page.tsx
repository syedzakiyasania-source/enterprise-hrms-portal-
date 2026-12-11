"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Lock, Mail, ArrowRight, ShieldCheck, User, Briefcase } from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "Employee", email: "employee@hrms.com", role: "EMPLOYEE" },
  { label: "Manager", email: "manager@hrms.com", role: "MANAGER" },
  { label: "HR Admin", email: "hr@hrms.com", role: "HR_ADMIN" },
  { label: "Finance", email: "finance@hrms.com", role: "FINANCE_ADMIN" },
  { label: "Sys Admin", email: "admin@hrms.com", role: "SYS_ADMIN" },
];

const BRD_ROLES = [
  { value: "EMPLOYEE", label: "Employee (Self-Service)" },
  { value: "MANAGER", label: "People Manager" },
  { value: "HR_ADMIN", label: "HR Administrator" },
  { value: "FINANCE_ADMIN", label: "Finance / Tax Administrator" },
  { value: "IT_ADMIN", label: "IT Service Desk / Admin" },
  { value: "LMS_ADMIN", label: "LMS / Compliance Administrator" },
  { value: "SYS_ADMIN", label: "System Administrator" },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("employee@hrms.com");
  const [password, setPassword] = useState("Password123!");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [designation, setDesignation] = useState("");
  const [role, setRole] = useState("EMPLOYEE");
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleForgotPassword() {
    setError("");
    setInfo("");
    if (!email) {
      setError("Enter your work email first to reset your password.");
      return;
    }
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const d = await res.json();
    if (res.ok && d.sent) {
      setInfo(`Password reset email sent to ${email} via Resend.`);
    } else {
      setError(d.error?.message || d.error || "Could not send password reset email.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) setError(data?.error?.message || "Authentication failed");
        else router.push("/dashboard");
      } else if (!otpStep) {
        const res = await fetch("/api/auth/send-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ firstName, lastName, email, password, role }),
        });
        const data = await res.json();
        if (!res.ok) setError(data?.error?.message || "Failed to send OTP");
        else {
          setOtpStep(true);
          setInfo(data.message || "6-digit OTP sent to your email.");
        }
      } else {
        const res = await fetch("/api/auth/verify-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, otp }),
        });
        const data = await res.json();
        if (!res.ok) setError(data?.error?.message || "Invalid OTP");
        else router.push("/dashboard");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/60 p-8">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Enterprise HRMS</h1>
            <p className="text-xs text-slate-500">Employee Management &amp; Self-Service Portal</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => { setMode("login"); setError(""); }}
            className={`py-2 text-xs font-semibold rounded-lg transition ${
              mode === "login" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode("register"); setError(""); setEmail(""); setPassword(""); }}
            className={`py-2 text-xs font-semibold rounded-lg transition ${
              mode === "register" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">First Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                      placeholder="Priya"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                    placeholder="Sharma"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Position / Role (BRD)</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white"
                >
                  {BRD_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Work Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                placeholder="name@hrms.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                placeholder="••••••••"
              />
            </div>
          </div>

          {mode === "register" && otpStep && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">Enter 6-Digit Email OTP</label>
              <input
                type="text"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-center text-lg tracking-widest font-mono text-slate-900"
                placeholder="000000"
              />
              <div className="flex justify-between text-xs">
                <button type="button" onClick={() => setOtpStep(false)} className="text-slate-500 hover:underline">← Edit Details</button>
                <button type="button" onClick={() => { setOtpStep(false); }} className="text-indigo-600 hover:underline font-medium">Resend OTP</button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition disabled:opacity-60"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In to Portal" : otpStep ? "Verify OTP & Complete Registration" : "Send Verification OTP"}
            <ArrowRight className="w-4 h-4" />
          </button>
          {mode === "login" && (
            <div className="text-right">
              <button type="button" onClick={handleForgotPassword} className="text-xs text-indigo-600 hover:underline font-medium">
                Forgot Password?
              </button>
            </div>
          )}
        </form>

        {mode === "login" && (
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-2.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              Quick-Fill Demo Role (Password: Password123!)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("Password123!");
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                    email === acc.email
                      ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
