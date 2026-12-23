import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Building2, Users, GraduationCap, ShieldCheck, Activity, CircleAlert } from "lucide-react";
import SignOutButton from "@/components/sign-out-button";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isPlatformAdmin, error: adminCheckError } = await supabase.rpc("is_platform_admin");
  if (adminCheckError) {
    return <main className="min-h-screen bg-[#f5f7fb] p-6"><div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-6"><CircleAlert className="mb-3 text-amber-600"/><h1 className="text-lg font-bold">Could not verify administrator access</h1><p className="mt-2 text-sm text-slate-600">The security check failed. Refresh the page or contact the platform owner. No admin data was loaded.</p></div></main>;
  }
  if (!isPlatformAdmin) redirect("/");

  const [institutesCount, studentsCount, teachersCount, instituteRows] = await Promise.all([
    supabase.from("institutes").select("id", { count: "exact", head: true }),
    supabase.from("students").select("id", { count: "exact", head: true }),
    supabase.from("teachers").select("id", { count: "exact", head: true }),
    supabase.from("institutes").select("id,name,email,status,created_at").order("created_at", { ascending: false }).limit(8),
  ]);

  const stats = [
    { label: "Registered institutes", value: institutesCount.count ?? 0, icon: Building2, note: "All platform tenants" },
    { label: "Total students", value: studentsCount.count ?? 0, icon: GraduationCap, note: "Across all institutes" },
    { label: "Total teachers", value: teachersCount.count ?? 0, icon: Users, note: "Across all institutes" },
  ];

  return <main className="min-h-screen bg-[#f5f7fb] text-[#17243a]">
    <header className="border-b border-[#e7ecf3] bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#172d55] text-white"><ShieldCheck size={21}/></div><div><div className="font-bold tracking-tight">CoachingOS</div><div className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#8995a7]">Platform control center</div></div></div><div className="flex items-center gap-3"><div className="text-right"><div className="text-xs font-semibold">Super Admin</div><div className="text-[11px] text-[#8995a7]">{user.email}</div></div><SignOutButton /></div></div></header>
    <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><div className="text-xs font-semibold uppercase tracking-[.14em] text-[#3568e8]">Platform administration</div><h1 className="mt-2 text-3xl font-bold tracking-tight">Overview</h1><p className="mt-2 text-sm text-[#7b8799]">Monitor CoachingOS institutes and platform-wide usage.</p></div><div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><Activity size={14}/> Admin access verified</div></div>
      <section className="mt-8 grid gap-4 md:grid-cols-3">{stats.map(({label,value,icon:Icon,note})=><div key={label} className="rounded-2xl border border-[#e7ecf3] bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm text-[#718096]">{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#edf3ff] text-[#3568e8]"><Icon size={18}/></span></div><div className="mt-4 text-3xl font-bold tabular-nums">{value.toLocaleString("en-IN")}</div><div className="mt-1 text-xs text-[#9aa5b5]">{note}</div></div>)}</section>
      <section className="mt-6 overflow-hidden rounded-2xl border border-[#e7ecf3] bg-white"><div className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-4"><div><h2 className="font-bold">Recently registered institutes</h2><p className="mt-1 text-xs text-[#8995a7]">Latest tenant accounts on the platform</p></div><span className="text-xs font-semibold text-[#718096]">{institutesCount.count ?? 0} total</span></div>
        {instituteRows.error ? <p className="p-5 text-sm text-red-600">Could not load institute records.</p> : instituteRows.data?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-[#f8fafd] text-xs text-[#7b8799]"><tr><th className="px-5 py-3 font-semibold">Institute</th><th className="px-5 py-3 font-semibold">Email</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Created</th></tr></thead><tbody>{instituteRows.data.map((institute)=> <tr key={institute.id} className="border-t border-[#edf0f5]"><td className="px-5 py-4 font-semibold">{institute.name}</td><td className="px-5 py-4 text-[#718096]">{institute.email || "—"}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${institute.status==="active"?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-600"}`}>{institute.status}</span></td><td className="px-5 py-4 text-xs text-[#718096]">{new Date(institute.created_at).toLocaleDateString("en-IN")}</td></tr>)}</tbody></table></div> : <div className="px-5 py-12 text-center"><Building2 className="mx-auto mb-3 text-[#a0aaba]" size={25}/><p className="font-semibold">No institutes registered yet</p><p className="mt-1 text-sm text-[#8995a7]">Institute registrations will appear here when owners complete onboarding.</p></div>}
      </section>
      <p className="mt-5 text-xs text-[#9aa5b5]">Signed in as {user.email}. Access is checked against the server-side platform admin allowlist on every request.</p>
    </div>
  </main>;
}
