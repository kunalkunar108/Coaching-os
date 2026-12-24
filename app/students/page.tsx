import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/sign-out-button";
import StudentForm from "./student-form";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isPlatformAdmin, error: adminCheckError } = await supabase.rpc("is_platform_admin");
  if (adminCheckError) redirect("/login?error=access-check");
  if (isPlatformAdmin) redirect("/super-admin");

  const { data: membership, error: membershipError } = await supabase
    .from("institute_members")
    .select("institute_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError) redirect("/login?error=workspace-check");
  if (!membership) redirect("/onboarding");

  const instituteId = membership.institute_id as string;
  const [{ data: institute }, { data: students, error: studentsError }] = await Promise.all([
    supabase.from("institutes").select("name").eq("id", instituteId).maybeSingle(),
    supabase.from("students")
      .select("id,full_name,admission_no,phone,email,joined_on,status")
      .eq("institute_id", instituteId)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-[#17243a]">
      <header className="flex min-h-[76px] items-center justify-between border-b border-[#e8edf3] bg-white px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="Back to overview" className="grid h-9 w-9 place-items-center rounded-xl border border-[#e2e8f0] text-[#526078] hover:bg-[#f5f7fb]"><ArrowLeft size={17}/></Link>
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#172d55] text-white"><GraduationCap size={22}/></div>
          <div><div className="text-[17px] font-bold tracking-tight">CoachingOS</div><div className="text-[11px] text-[#8995a7]">{institute?.name || "Institute workspace"}</div></div>
        </div>
        <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><div className="text-xs font-semibold">{user.email}</div><div className="text-[10px] text-[#8995a7]">Institute member</div></div><SignOutButton /></div>
      </header>

      <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#8995a7]">Workspace / Students</p><h1 className="mt-2 text-[26px] font-bold tracking-tight">Student management</h1><p className="mt-1 text-sm text-[#8995a7]">Add and view student records for this institute.</p></div>
          <div className="rounded-xl border border-[#e2e8f0] bg-white px-4 py-3 text-sm font-semibold text-[#526078]"><Users className="mr-2 inline" size={16}/>{students?.length ?? 0} students</div>
        </div>

        <section className="mt-7 rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-7">
          <h2 className="text-base font-bold">Add a student</h2>
          <p className="mt-1 mb-5 text-xs text-[#8995a7]">Fields marked * are required. Admission numbers must be unique within your institute.</p>
          <StudentForm instituteId={instituteId}/>
        </section>

        <section className="mt-6 rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-7">
          <div className="flex items-center justify-between"><div><h2 className="text-base font-bold">Student directory</h2><p className="mt-1 text-xs text-[#8995a7]">Newest records appear first.</p></div></div>
          {studentsError ? <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">Could not load students: {studentsError.message}</p> : students?.length ? (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead><tr className="border-b border-[#edf0f5] text-[11px] uppercase tracking-wide text-[#8995a7]"><th className="px-3 py-3">Student</th><th className="px-3 py-3">Admission no.</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Joined</th><th className="px-3 py-3">Status</th></tr></thead>
                <tbody>{students.map((student) => <tr key={student.id} className="border-b border-[#f0f2f6] last:border-0"><td className="px-3 py-4"><div className="font-semibold">{student.full_name}</div><div className="mt-1 text-xs text-[#8995a7]">{student.email || "No email added"}</div></td><td className="px-3 py-4 text-xs">{student.admission_no}</td><td className="px-3 py-4 text-xs">{student.phone || "—"}</td><td className="px-3 py-4 text-xs">{student.joined_on}</td><td className="px-3 py-4"><span className="rounded-full bg-[#edf7f1] px-2.5 py-1 text-[10px] font-semibold text-[#27734f]">{student.status}</span></td></tr>)}</tbody>
              </table>
            </div>
          ) : <div className="mt-5 rounded-xl bg-[#f8fafd] p-6 text-center"><p className="text-sm font-semibold">No students yet</p><p className="mt-1 text-xs text-[#8995a7]">Use the form above to add your first student.</p></div>}
        </section>
        <p className="mt-6 text-center text-[10px] text-[#a0aaba]">CoachingOS · Institute-scoped student records</p>
      </div>
    </main>
  );
}
