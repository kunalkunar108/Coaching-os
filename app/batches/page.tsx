import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/sign-out-button";
import BatchesManager from "./batches-manager";

export const dynamic = "force-dynamic";

export default async function BatchesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isPlatformAdmin, error: adminCheckError } = await supabase.rpc("is_platform_admin");
  if (adminCheckError) redirect("/login?error=access-check");
  if (isPlatformAdmin) redirect("/super-admin");

  const { data: membership, error: membershipError } = await supabase
    .from("institute_members").select("institute_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (membershipError) redirect("/login?error=workspace-check");
  if (!membership) redirect("/onboarding");

  const instituteId = membership.institute_id as string;
  const [instituteResult, batchesResult, coursesResult, teachersResult] = await Promise.all([
    supabase.from("institutes").select("name").eq("id", instituteId).maybeSingle(),
    supabase.from("batches").select("id,name,code,course_id,teacher_id,start_date,end_date,capacity,status,days_of_week,start_time,end_time,created_at").eq("institute_id", instituteId).order("created_at", { ascending: false }),
    supabase.from("courses").select("id,name,code").eq("institute_id", instituteId).eq("is_active", true).order("name"),
    supabase.from("teachers").select("id,full_name,subjects").eq("institute_id", instituteId).eq("status", "active").order("full_name"),
  ]);

  const loadError = batchesResult.error || coursesResult.error || teachersResult.error;

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-[#17243a]">
      <header className="flex min-h-[76px] items-center justify-between border-b border-[#e8edf3] bg-white px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="Back to overview" className="grid h-9 w-9 place-items-center rounded-xl border border-[#e2e8f0] text-[#526078] hover:bg-[#f5f7fb]"><ArrowLeft size={17}/></Link>
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#172d55] text-white"><GraduationCap size={22}/></div>
          <div><div className="text-[17px] font-bold tracking-tight">CoachingOS</div><div className="text-[11px] text-[#8995a7]">{instituteResult.data?.name || "Institute workspace"}</div></div>
        </div>
        <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><div className="text-xs font-semibold">{user.email}</div><div className="text-[10px] text-[#8995a7]">Institute member</div></div><SignOutButton /></div>
      </header>
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10">
        <div className="mb-7"><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#8995a7]">Workspace / Batches</p><h1 className="mt-2 text-[26px] font-bold tracking-tight">Batches</h1><p className="mt-1 text-sm text-[#8995a7]">Organise courses into scheduled student groups and assign teachers.</p></div>
        {loadError ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Could not load batch data: {loadError.message}</div> : <BatchesManager instituteId={instituteId} initialBatches={batchesResult.data || []} courses={coursesResult.data || []} teachers={teachersResult.data || []}/>}
        <p className="mt-6 text-center text-[10px] text-[#a0aaba]">CoachingOS · Institute-scoped batch records</p>
      </div>
    </main>
  );
}
