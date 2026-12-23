"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      window.location.assign("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in. Please try again.");
      setLoading(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-10">
    <section className="w-full max-w-[440px] rounded-3xl border border-[#e8edf3] bg-white p-7 shadow-sm sm:p-9">
      <div className="mb-8 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#172d55] text-lg font-bold text-white">C</div><div><div className="text-lg font-bold">CoachingOS</div><div className="text-[11px] tracking-wide text-[#8995a7]">INSTITUTE MANAGEMENT</div></div></div>
      <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-sm text-[#738096]">Sign in to continue to your institute workspace.</p>
      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <label className="block text-sm font-medium text-[#344258]">Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-[#dfe5ee] px-4 py-3 text-sm outline-none focus:border-[#3568e8]" placeholder="you@example.com"/></label>
        <label className="block text-sm font-medium text-[#344258]">Password
          <span className="relative mt-2 block">
            <input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-xl border border-[#dfe5ee] px-4 py-3 pr-12 text-sm outline-none focus:border-[#3568e8]" placeholder="Your password"/>
            <button type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex items-center px-3 text-[#738096] hover:text-[#344258] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#3568e8]">
              {showPassword ? <EyeOff size={19} aria-hidden="true"/> : <Eye size={19} aria-hidden="true"/>}
            </button>
          </span>
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-[#3568e8] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{loading?"Signing in…":"Sign in"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-[#738096]">New to CoachingOS? <Link className="font-semibold text-[#3568e8]" href="/signup">Create an account</Link></p>
    </section>
  </main>;
}
