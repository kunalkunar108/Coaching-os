"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (password.length < 8) { setError("Use a password with at least 8 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(), password,
        options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin + "/auth/callback?next=/" },
      });
      if (error) throw error;
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your account. Please try again.");
    } finally { setLoading(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-10">
    <section className="w-full max-w-[460px] rounded-3xl border border-[#e8edf3] bg-white p-7 shadow-sm sm:p-9">
      <div className="mb-8 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#172d55] text-lg font-bold text-white">C</div><div><div className="text-lg font-bold">CoachingOS</div><div className="text-[11px] tracking-wide text-[#8995a7]">INSTITUTE MANAGEMENT</div></div></div>
      {submitted ? <><div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-xl text-emerald-700">✓</div><h1 className="text-2xl font-bold tracking-tight">Check your email</h1><p className="mt-3 text-sm leading-6 text-[#738096]">We sent a verification link to <strong className="text-[#344258]">{email}</strong>. Open it to confirm your email address, then return here and sign in.</p><Link href="/login" className="mt-7 block rounded-xl bg-[#3568e8] px-4 py-3 text-center text-sm font-semibold text-white">Go to sign in</Link></> : <>
      <h1 className="text-2xl font-bold tracking-tight">Create your account</h1><p className="mt-2 text-sm text-[#738096]">Set up your secure CoachingOS sign-in.</p>
      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <label className="block text-sm font-medium text-[#344258]">Full name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name" className="mt-2 w-full rounded-xl border border-[#dfe5ee] px-4 py-3 text-sm outline-none focus:border-[#3568e8]" placeholder="Your name"/></label>
        <label className="block text-sm font-medium text-[#344258]">Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" className="mt-2 w-full rounded-xl border border-[#dfe5ee] px-4 py-3 text-sm outline-none focus:border-[#3568e8]" placeholder="you@example.com"/></label>
        <label className="block text-sm font-medium text-[#344258]">Password
          <span className="relative mt-2 block">
            <input type={showPassword ? "text" : "password"} required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" className="w-full rounded-xl border border-[#dfe5ee] px-4 py-3 pr-12 text-sm outline-none focus:border-[#3568e8]" placeholder="At least 8 characters"/>
            <button type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex items-center px-3 text-[#738096] hover:text-[#344258] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#3568e8]">
              {showPassword ? <EyeOff size={19} aria-hidden="true"/> : <Eye size={19} aria-hidden="true"/>}
            </button>
          </span>
        </label>
        <label className="block text-sm font-medium text-[#344258]">Confirm password
          <span className="relative mt-2 block">
            <input type={showConfirmPassword ? "text" : "password"} required minLength={8} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} autoComplete="new-password" className="w-full rounded-xl border border-[#dfe5ee] px-4 py-3 pr-12 text-sm outline-none focus:border-[#3568e8]" placeholder="Enter password again"/>
            <button type="button" onClick={()=>setShowConfirmPassword(value=>!value)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} aria-pressed={showConfirmPassword} className="absolute inset-y-0 right-0 flex items-center px-3 text-[#738096] hover:text-[#344258] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#3568e8]">
              {showConfirmPassword ? <EyeOff size={19} aria-hidden="true"/> : <Eye size={19} aria-hidden="true"/>}
            </button>
          </span>
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-[#3568e8] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{loading?"Creating account…":"Create account"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-[#738096]">Already registered? <Link className="font-semibold text-[#3568e8]" href="/login">Sign in</Link></p>
      <p className="mt-5 text-center text-xs leading-5 text-[#9aa5b5]">Creating an account does not automatically grant institute or Super Admin permissions.</p>
      </>}
    </section>
  </main>;
}
