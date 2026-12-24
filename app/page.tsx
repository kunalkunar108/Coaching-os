import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Activity, BookOpen, CreditCard, GraduationCap, Users, Wallet, CalendarCheck, Building2 } from "lucide-react";
import SignOutButton from "@/components/sign-out-button";

export const dynamic = "force-dynamic";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

const workspaceNav = [
  { label: "Admissions", icon: Users },
  { label: "Students", icon: Users, href: "/students" },
  { label: "Courses", icon: BookOpen, href: "/courses" },
  { label: "Batches", icon: CalendarCheck, href: "/batches" },
  { label: "Teachers", icon: GraduationCap, href: "/teachers" },
  { label: "Attendance", icon: CalendarCheck },
  { label: "Fees & payments", icon: CreditCard },
];

function getIndiaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default async function Home() {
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
  const today = getIndiaDate();
  const monthStart = `${today.slice(0, 7)}-01`;
  const monthStartISO = `${monthStart}T00:00:00+05:30`;

  const [
    instituteResult,
    studentsResult,
    batchesResult,
    coursesResult,
    teachersResult,
    paymentsResult,
    attendanceResult,
    recentStudentsResult,
    recentPaymentsResult,
  ] = await Promise.all([
    supabase.from("institutes").select("name").eq("id", instituteId).maybeSingle(),
    supabase.from("students").select("id", { count: "exact", head: true }).eq("institute_id", instituteId),
    supabase.from("batches").select("id", { count: "exact", head: true }).eq("institute_id", instituteId).eq("status", "active"),
    supabase.from("courses").select("id", { count: "exact", head: true }).eq("institute_id", instituteId).eq("is_active", true),
    supabase.from("teachers").select("id", { count: "exact", head: true }).eq("institute_id", instituteId).eq("status", "active"),
    supabase.from("payments").select("amount").eq("institute_id", instituteId).gte("paid_at", monthStartISO),
    supabase.from("attendance").select("status").eq("institute_id", instituteId).eq("attendance_date", today),
    supabase.from("students").select("id,full_name,admission_no,joined_on").eq("institute_id", instituteId).order("created_at", { ascending: false }).limit(5),
    supabase.from("payments").select("id,amount,paid_at,method,reference_no").eq("institute_id", instituteId).order("paid_at", { ascending: false }).limit(5),
  ]);

  const paymentTotal = paymentsResult.data?.reduce((sum, payment) => sum + Number(payment.amount || 0), 0) ?? 0;
  const attendanceRows = attendanceResult.data ?? [];
  const attendanceMarked = attendanceRows.length;
  const attendancePresent = attendanceRows.filter((row) => row.status === "present" || row.status === "late").length;
  const attendanceRate = attendanceMarked ? Math.round((attendancePresent / attendanceMarked) * 100) : null;

  const stats = [
    { label: "Total students", value: studentsResult.error ? "—" : (studentsResult.count ?? 0).toLocaleString("en-IN"), note: "All student records", icon: Users },
    { label: "Active courses", value: coursesResult.error ? "—" : (coursesResult.count ?? 0).toLocaleString("en-IN"), note: "Available courses", icon: GraduationCap },
    { label: "Active batches", value: batchesResult.error ? "—" : (batchesResult.count ?? 0).toLocaleString("en-IN"), note: "Currently running", icon: BookOpen },
    { label: "Fees collected", value: paymentsResult.error ? "—" : formatCurrency(paymentTotal), note: "This month", icon: Wallet },
    { label: "Attendance today", value: attendanceResult.error ? "—" : attendanceRate === null ? "—" : `${attendanceRate}%`, note: attendanceResult.error ? "Could not load records" : attendanceMarked ? `${attendanceMarked} attendance records` : "No attendance marked yet", icon: Activity },
  ];

  const hasLoadError = [instituteResult, studentsResult, batchesResult, coursesResult, teachersResult, paymentsResult, attendanceResult, recentStudentsResult, recentPaymentsResult].some((result) => result.error);

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-[#17243a] lg:flex">
      <aside className="hidden w-[252px] shrink-0 flex-col border-r border-[#e8edf3] bg-white px-5 py-6 lg:flex">
        <div className="mb-10 flex items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#172d55] text-white"><GraduationCap size={22}/></div>
          <div><div className="text-[17px] font-bold tracking-tight">CoachingOS</div><div className="text-[11px] text-[#8995a7]">INSTITUTE MANAGEMENT</div></div>
        </div>
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#9aa5b5]">Workspace</div>
        <nav className="space-y-1">
          <Link href="/" className="flex items-center gap-3 rounded-xl bg-[#edf3ff] px-3 py-3 text-[13px] font-medium text-[#3568e8]"><Building2 size={17}/> Overview</Link>
          {workspaceNav.map(({ label, icon: Icon, href }) => href ? <Link key={label} href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium text-[#526078] transition hover:bg-[#f4f7fc] hover:text-[#3568e8]"><Icon size={17}/>{label}</Link> : <div key={label} aria-disabled="true" className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium text-[#a0aaba]"><Icon size={17}/>{label}<span className="ml-auto text-[9px]">Soon</span></div>)}
        </nav>
        <div className="mt-auto rounded-2xl bg-[#f4f7fc] p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold"><Activity size={15} className="text-[#2b9b71]"/> Your workspace</div>
          <p className="text-[11px] leading-5 text-[#7b8799]">Live figures are scoped to your institute.</p>
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="flex min-h-[76px] items-center justify-between border-b border-[#e8edf3] bg-white px-5 py-4 sm:px-8">
          <div><div className="text-xs text-[#8995a7]">Workspace / Overview</div><div className="mt-1 text-sm font-semibold">{instituteResult.data?.name || "Institute workspace"}</div></div>
          <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><div className="text-xs font-semibold">{user.email}</div><div className="text-[10px] text-[#8995a7]">Institute member</div></div><SignOutButton /></div>
        </header>

        <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><div className="text-[26px] font-bold tracking-tight">Institute overview</div><p className="mt-1 text-sm text-[#8995a7]">Live operational summary for {instituteResult.data?.name || "your institute"}.</p></div>
            <div className="rounded-xl border border-[#e2e8f0] bg-white px-4 py-2.5 text-xs font-semibold text-[#526078]">Today · {new Date(`${today}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}</div>
          </div>

          {hasLoadError && <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">Some dashboard data could not be loaded. Affected figures are shown as unavailable; no sample figures are being substituted.</div>}

          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {stats.map(({ label, value, note, icon: Icon }) => <div key={label} className="rounded-2xl border border-[#e8edf3] bg-white p-5">
              <div className="flex items-center justify-between"><span className="text-xs font-medium text-[#7b8799]">{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f2f5fb] text-[#5d77ac]"><Icon size={17}/></span></div>
              <div className="mt-4 text-[27px] font-bold tracking-tight">{value}</div><div className="mt-1 text-[10px] text-[#a0aaba]">{note}</div>
            </div>)}
          </div>

          <div className="mt-6 grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2"><Wallet size={17} className="text-[#5d77ac]"/><h2 className="text-sm font-bold">Fee collection</h2></div>
              <p className="mt-1 text-xs text-[#8995a7]">Payments recorded this month</p>
              <div className="mt-5 text-3xl font-bold">{paymentsResult.error ? "Unavailable" : formatCurrency(paymentTotal)}</div>
              <p className="mt-2 text-xs text-[#8995a7]">{paymentsResult.data?.length ?? 0} payment entries this month</p>
            </section>

            <section className="rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2"><Users size={17} className="text-[#5d77ac]"/><h2 className="text-sm font-bold">Workspace snapshot</h2></div>
              <div className="mt-5 grid grid-cols-2 gap-4">
                <div><div className="text-2xl font-bold">{teachersResult.error ? "—" : teachersResult.count ?? 0}</div><div className="mt-1 text-xs text-[#8995a7]">Active teachers</div></div>
                <div><div className="text-2xl font-bold">{studentsResult.error ? "—" : studentsResult.count ?? 0}</div><div className="mt-1 text-xs text-[#8995a7]">Total students</div></div>
              </div>
            </section>
          </div>

          <div className="mt-6 grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-[#e8edf3] bg-white p-5">
              <div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">Recent admissions</h2><p className="mt-1 text-xs text-[#8995a7]">Latest students added to this institute</p></div></div>
              {recentStudentsResult.error ? <p className="mt-5 text-sm text-red-600">Could not load admissions.</p> : recentStudentsResult.data?.length ? <div className="mt-4 divide-y divide-[#edf0f5]">{recentStudentsResult.data.map((student) => <div key={student.id} className="flex items-center justify-between gap-3 py-3"><div><div className="text-xs font-semibold">{student.full_name}</div><div className="mt-1 text-[10px] text-[#8995a7]">Admission {student.admission_no}</div></div><div className="text-[10px] text-[#8995a7]">{student.joined_on}</div></div>)}</div> : <p className="mt-5 rounded-xl bg-[#f8fafd] p-4 text-xs text-[#8995a7]">No students have been added yet.</p>}
            </section>

            <section className="rounded-2xl border border-[#e8edf3] bg-white p-5">
              <div className="flex items-center gap-2"><CreditCard size={17} className="text-[#5d77ac]"/><h2 className="text-sm font-bold">Recent payments</h2></div>
              <p className="mt-1 text-xs text-[#8995a7]">Latest manual payment entries</p>
              {recentPaymentsResult.error ? <p className="mt-5 text-sm text-red-600">Could not load payments.</p> : recentPaymentsResult.data?.length ? <div className="mt-4 divide-y divide-[#edf0f5]">{recentPaymentsResult.data.map((payment) => <div key={payment.id} className="flex items-center justify-between gap-3 py-3"><div><div className="text-xs font-semibold">{formatCurrency(Number(payment.amount))}</div><div className="mt-1 text-[10px] text-[#8995a7]">{payment.method.replace("_", " ")}{payment.reference_no ? ` · ${payment.reference_no}` : ""}</div></div><div className="text-[10px] text-[#8995a7]">{new Date(payment.paid_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</div></div>)}</div> : <p className="mt-5 rounded-xl bg-[#f8fafd] p-4 text-xs text-[#8995a7]">No payments have been recorded yet.</p>}
            </section>
          </div>
          <p className="mt-6 text-center text-[10px] text-[#a0aaba]">CoachingOS · Institute-scoped live data</p>
        </div>
      </section>
    </main>
  );
}
