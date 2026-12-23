"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, MapPin, Phone, Mail, ArrowRight, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import SignOutButton from "@/components/sign-out-button";

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Enter an institute name with at least 2 characters.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: createError } = await supabase.rpc("create_institute_for_current_user", {
        p_name: name.trim(),
        p_email: email.trim() || null,
        p_phone: phone.trim() || null,
        p_address: address.trim() || null,
      });
      if (createError) throw createError;
      if (!data) throw new Error("Institute was not created. Please try again.");
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your institute. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-10">
      <section className="w-full max-w-[560px] rounded-3xl border border-[#e8edf3] bg-white p-7 shadow-sm sm:p-10">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#172d55] text-white"><GraduationCap size={23}/></div>
          <div><div className="text-lg font-bold">CoachingOS</div><div className="text-[11px] tracking-wide text-[#8995a7]">INSTITUTE MANAGEMENT</div></div>
          <div className="ml-auto"><SignOutButton /></div>
        </div>
        <div className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf3ff] text-[#3568e8]"><Building2 size={21}/></div>
        <h1 className="text-2xl font-bold tracking-tight text-[#17243b]">Set up your institute</h1>
        <p className="mt-2 text-sm leading-6 text-[#738096]">Create your institute workspace. Your account will become its owner, and your institute data will remain separate from other coaching centres.</p>
        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <label className="block text-sm font-medium text-[#344258]">Institute name <span className="text-red-500">*</span>
            <input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)} autoComplete="organization" placeholder="e.g. Bright Future Coaching Centre" className="mt-2 w-full rounded-xl border border-[#dfe5ee] px-4 py-3 text-sm outline-none focus:border-[#3568e8]"/>
          </label>
          <label className="block text-sm font-medium text-[#344258]">Institute email <span className="font-normal text-[#9aa5b5]">(optional)</span>
            <span className="relative mt-2 block"><Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9aa5b5]"/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="office@example.com" className="w-full rounded-xl border border-[#dfe5ee] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#3568e8]"/></span>
          </label>
          <label className="block text-sm font-medium text-[#344258]">Contact number <span className="font-normal text-[#9aa5b5]">(optional)</span>
            <span className="relative mt-2 block"><Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9aa5b5]"/><input type="tel" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} autoComplete="tel" placeholder="+91 98765 43210" className="w-full rounded-xl border border-[#dfe5ee] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#3568e8]"/></span>
          </label>
          <label className="block text-sm font-medium text-[#344258]">Institute address <span className="font-normal text-[#9aa5b5]">(optional)</span>
            <span className="relative mt-2 block"><MapPin size={16} className="absolute left-4 top-4 text-[#9aa5b5]"/><textarea rows={3} value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address" placeholder="Area, city, state" className="w-full resize-y rounded-xl border border-[#dfe5ee] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#3568e8]"/></span>
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm leading-5 text-red-700">{error}</p>}
          <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3568e8] px-4 py-3.5 text-sm font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Creating institute…" : "Create institute workspace"} {!loading && <ArrowRight size={16}/>}
          </button>
        </form>
        <p className="mt-5 text-center text-xs leading-5 text-[#9aa5b5]">You can add courses, batches, teachers and students after setup. Institute registration does not require an online payment.</p>
      </section>
    </main>
  );
}
