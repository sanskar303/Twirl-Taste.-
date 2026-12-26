"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Coffee,
  Mail,
  Lock,
  KeyRound,
  UserPlus,
  LogIn,
  ShieldCheck,
  ArrowLeft,
  Delete,
  CheckCircle2,
} from "lucide-react";
import { usePos } from "@/context/PosContext";

type AuthTab = "password" | "pin" | "register";

export default function LoginPage() {
  const router = useRouter();
  const { user, setUser, pushToast } = usePos();

  const [tab, setTab] = useState<AuthTab>("password");
  const [email, setEmail] = useState("manager@cafeflow.in");
  const [password, setPassword] = useState("admin123");
  const [pin, setPin] = useState("");

  // Register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPin, setRegPin] = useState("");
  const [regRole, setRegRole] = useState<"cashier" | "manager">("cashier");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePasswordLogin = async (
    e?: React.FormEvent,
    overrideEmail?: string,
    overridePassword?: string
  ) => {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: overrideEmail ?? email,
          password: overridePassword ?? password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Sign in failed");
      }
      setUser(data.user);
      pushToast({
        title: `Welcome back, ${data.user.name}`,
        description: `Signed in as ${data.user.role}. Orders will be attributed to your shift.`,
        variant: "success",
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in");
    } finally {
      setLoading(false);
    }
  };

  const handlePinLogin = async (pinValue: string) => {
    if (pinValue.length < 4) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPin("");
        throw new Error(data.error || "Invalid PIN");
      }
      setUser(data.user);
      pushToast({
        title: `Shift unlocked: ${data.user.name}`,
        description: "Fast PIN sign-in succeeded.",
        variant: "success",
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "PIN sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const handlePinDigit = (digit: string) => {
    if (loading || pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      handlePinLogin(next);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          pin: regPin || undefined,
          role: regRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }
      setUser(data.user);
      pushToast({
        title: `Staff account created`,
        description: `Signed in as ${data.user.name} (${data.user.role}).`,
        variant: "success",
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-5xl items-center justify-center px-4 py-8">
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12">
        {/* Left Brand & Demo Credentials Panel */}
        <div className="flex flex-col justify-between bg-slate-900 p-8 text-white lg:col-span-5">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Counter POS
            </Link>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg">
                <Coffee className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">
                  CafeFlow POS
                </h1>
                <p className="text-xs text-slate-400">
                  Staff Shift & Counter Authentication
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-300">
              Sign in to attribute orders to your cashier shift, track edit and
              void audit trails, and manage menu pricing across counter devices.
            </p>

            {user && (
              <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  Currently signed in as <strong>{user.name}</strong> ({user.role})
                </span>
              </div>
            )}
          </div>

          {/* Demo Staff Quick Sign-In Cards */}
          <div className="mt-8 space-y-2.5 border-t border-slate-800 pt-6">
            <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
              Instant Demo Accounts
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                handlePasswordLogin(undefined, "manager@cafeflow.in", "admin123")
              }
              className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-left transition hover:border-indigo-500 hover:bg-slate-800"
            >
              <div>
                <p className="text-xs font-bold text-white">
                  Aarav Sharma (Manager)
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  manager@cafeflow.in • PIN: 1234
                </p>
              </div>
              <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white">
                Sign In
              </span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                handlePasswordLogin(undefined, "cashier@cafeflow.in", "cashier123")
              }
              className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-left transition hover:border-emerald-500 hover:bg-slate-800"
            >
              <div>
                <p className="text-xs font-bold text-white">
                  Priya Nair (Cashier)
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  cashier@cafeflow.in • PIN: 2580
                </p>
              </div>
              <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                Sign In
              </span>
            </button>
          </div>
        </div>

        {/* Right Interactive Auth Tabs */}
        <div className="p-6 sm:p-8 lg:col-span-7">
          {/* Segmented Mode Tabs */}
          <div className="mb-6 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setTab("password");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                tab === "password"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LogIn className="h-3.5 w-3.5" /> Email Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("pin");
                setPin("");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                tab === "pin"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" /> Quick PIN
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                tab === "register"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" /> New Staff
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* TAB 1: Email & Password */}
          {tab === "password" && (
            <form onSubmit={(e) => handlePasswordLogin(e)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Staff Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="manager@cafeflow.in"
                    className="w-full rounded-xl border border-slate-300 py-2.5 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 py-2.5 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {loading ? "Signing In..." : "Sign In to Counter"}
              </button>
            </form>
          )}

          {/* TAB 2: Tactile Counter PIN Pad */}
          {tab === "pin" && (
            <div className="mx-auto max-w-xs space-y-5 text-center">
              <div>
                <p className="text-xs font-bold text-slate-600">
                  Enter 4-digit Cashier PIN
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Manager: <span className="font-mono font-bold">1234</span> • Cashier:{" "}
                  <span className="font-mono font-bold">2580</span>
                </p>
              </div>

              {/* PIN Indicator Dots */}
              <div className="flex items-center justify-center gap-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 font-mono text-xl font-black transition ${
                      pin.length > idx
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-slate-50 text-slate-300"
                    }`}
                  >
                    {pin.length > idx ? "•" : ""}
                  </div>
                ))}
              </div>

              {/* Numeric Touch Keypad */}
              <div className="grid grid-cols-3 gap-2.5">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={loading}
                    onClick={() => handlePinDigit(d)}
                    className="h-13 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-lg font-extrabold text-slate-900 transition hover:border-indigo-300 hover:bg-indigo-50 active:scale-95"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPin("")}
                  className="h-13 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-500 hover:bg-slate-100"
                >
                  CLEAR
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handlePinDigit("0")}
                  className="h-13 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-lg font-extrabold text-slate-900 transition hover:border-indigo-300 hover:bg-indigo-50 active:scale-95"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => setPin((p) => p.slice(0, -1))}
                  className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  aria-label="Backspace"
                >
                  <Delete className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: Register New Staff */}
          {tab === "register" && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Rohan Verma"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Work Email *
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="rohan@cafeflow.in"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    4-Digit Counter PIN
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{4,6}"
                    maxLength={6}
                    value={regPin}
                    onChange={(e) =>
                      setRegPin(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="e.g. 4321"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Counter Role
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRegRole("cashier")}
                    className={`rounded-xl border py-2 text-xs font-bold ${
                      regRole === "cashier"
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    Cashier Staff
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegRole("manager")}
                    className={`rounded-xl border py-2 text-xs font-bold ${
                      regRole === "manager"
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    Store Manager
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-indigo-600 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {loading ? "Creating Account..." : "Create Staff Account"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
