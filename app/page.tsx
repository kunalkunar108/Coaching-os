import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Activity, ArrowDownRight, ArrowUpRight, Bell, BookOpen, CalendarDays, CheckCircle2, ChevronDown, CircleHelp, CreditCard, GraduationCap, LayoutDashboard, MoreHorizontal, Plus, Search, Settings2, Users, Wallet } from "lucide-react";
import SignOutButton from "@/components/sign-out-button";

const nav = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Admissions", icon: Plus },
  { label: "Students", icon: Users },
  { label: "Courses & batches", icon: BookOpen },
  { label: "Attendance", icon: CheckCircle2 },
  { label: "Timetable", icon: CalendarDays },
  { label: "Fees & payments", icon: CreditCard },
];
const stats = [
  { label: "Total students", value: "1,284", change: "+12.8%", note: "vs. last month", icon: Users, positive: true },
  { label: "Active batches", value: "36", change: "+4", note: "this session", icon: BookOpen, positive: true },
  { label: "Fees collected", value: "₹4.82L", change: "+8.2%", note: "vs. last month", icon: Wallet, positive: true },
  { label: "Attendance today", value: "91.4%", change: "-1.6%", note: "vs. yesterday", icon: Activity, positive: false },
];

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isPlatformAdmin, error: adminCheckError } = await supabase.rpc("is_platform_admin");
  if (adminCheckError) redirect("/login?error=access-check");
  if (isPlatformAdmin) redirect("/super-admin");

  const { data: memberships, error: membershipError } = await supabase
    .from("institute_members")
    .select("institute_id")
    .eq("user_id", user.id)
    .limit(1);
  if (membershipError) redirect("/login?error=workspace-check");
  if (!memberships || memberships.length === 0) redirect("/onboarding");

  return <main className="min-h-screen lg:flex">
    <aside className="hidden w-[252px] shrink-0 flex-col border-r border-[#e8edf3] bg-white px-5 py-6 lg:flex">
      <div className="mb-10 flex items-center gap-3 px-2"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#172d55] text-white"><GraduationCap size={22}/></div><div><div className="text-[17px] font-bold tracking-tight">CoachingOS</div><div className="text-[11px] text-[#8995a7]">INSTITUTE MANAGEMENT</div></div></div>
      <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#9aa5b5]">Workspace</div>
      <nav className="space-y-1">{nav.map(({label,icon:Icon,active})=><a key={label} href="#" className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium ${active?"bg-[#edf3ff] text-[#3568e8]":"text-[#66748a] hover:bg-[#f6f8fb]"}`}><Icon size={17}/>{label}</a>)}</nav>
      <div className="mb-3 mt-9 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#9aa5b5]">Manage</div>
      <nav className="space-y-1"><a href="#" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium text-[#66748a]"><Settings2 size={17}/> Staff & permissions</a><a href="#" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium text-[#66748a]"><CircleHelp size={17}/> Help & support</a></nav>
      <div className="mt-auto rounded-2xl bg-[#f4f7fc] p-4"><div className="mb-2 flex items-center gap-2 text-xs font-semibold"><CheckCircle2 size={15} className="text-[#2b9b71}"/> Your workspace</div><p className="text-[11px] leading-5 text-[#7b8799]">Your institute operations, organised in one place.</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e1e7f0]"><div className="h-full w-2/3 rounded-full bg-[#3568e8}"/></div><div className="mt-2 text-[10px] text-[#8995a7]">Setup progress · 4 of 6</div></div>
    </aside>
    <section className="min-w-0 flex-1">
      <header className="flex h-[76px] items-center justify-between border-b border-[#e8edf3] bg-white px-5 sm:px-8"><div><div className="text-xs text-[#8995a7]">Workspace / Overview</div><div className="mt-1 text-sm font-semibold">Institute workspace</div></div><div className="flex items-center gap-3"><div className="hidden items-center gap-2 rounded-xl border border-[#e8edf3] px-3 py-2 text-xs text-[#8995a7] sm:flex"><Search size={15}/> Search anything <span className="ml-5 rounded border px-1.5 py-0.5 text-[10px]">⌘ K</span></div><button aria-label="Notifications" className="relative rounded-xl border border-[#e8edf3] p-2.5 text-[#66748a]"><Bell size={17}/><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#ed795e]"/></button><div className="flex items-center gap-2 border-l border-[#e8edf3] pl-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-[#e8efff] text-xs font-bold text-[#3568e8]">CO</div><div className="hidden sm:block"><div className="text-xs font-semibold">Institute Admin</div><div className="text-[10px] text-[#8995a7]">Active workspace</div></div><ChevronDown size={14} className="text-[#8995a7]"/></div><SignOutButton /></div></header>
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10"><div className="flex flex-wrap items-end justify-between gap-4"><div><div className="text-[26px] font-bold tracking-tight">Institute overview</div><p className="mt-1 text-sm text-[#8995a7]">Here’s what’s happening at your institute today.</p></div><div className="flex gap-2"><button className="rounded-xl border border-[#e2e8f0] bg-white px-4 py-2.5 text-xs font-semibold text-[#526078]">Last 30 days <ChevronDown className="ml-2 inline" size={13}/></button><button className="rounded-xl bg-[#3568e8] px-4 py-2.5 text-xs font-semibold text-white shadow-sm"><Plus className="mr-1 inline" size={14}/> Add student</button></div></div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({label,value,change,note,icon:Icon,positive})=><div key={label} className="rounded-2xl border border-[#e8edf3] bg-white p-5"><div className="flex items-center justify-between"><span className="text-xs font-medium text-[#7b8799]">{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f2f5fb] text-[#5d77ac]"><Icon size={17}/></span></div><div className="mt-4 flex items-end justify-between"><div className="text-[27px] font-bold tracking-tight">{value}</div><span className={`mb-1 flex items-center gap-0.5 text-[11px] font-semibold ${positive?"text-[#26966d]":"text-[#d47b56]"}`}>{positive?<ArrowUpRight size={13}/>:<ArrowDownRight size={13}/ >}{change}</span></div><div className="mt-1 text-[10px] text-[#a0aaba]">{note}</div></div>)}</div>
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]"><div className="rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><div><div className="text-sm font-bold">Fee collection</div><div className="mt-1 text-xs text-[#8995a7]">Collection overview · sample data</div></div><button aria-label="More options" className="rounded-lg p-2 text-[#8995a7]"><MoreHorizontal size={18}/></button></div><div className="mt-6 flex items-end gap-3"><div className="text-3xl font-bold">₹4,82,400</div><div className="mb-1 text-[11px] font-semibold text-[#26966d]">+8.2%</div></div><div className="mt-6 flex h-[170px] items-end gap-2 sm:gap-4">{[38,52,45,68,57,78,63,87,72,94,75,100].map((v,i)=><div key={i} className="flex flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-md bg-[#dce7ff]" style={{height:`${v}%`}}/><span className="text-[9px] text-[#a0aaba]">{["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i]}</span></div>)}</div></div>
      <div className="rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><div className="text-sm font-bold">Today’s schedule</div><button className="text-xs font-semibold text-[#3568e8]">View timetable</button></div><div className="mt-5 space-y-4">{[{time:"09:00 AM",name:"Class 12 · Physics",room:"Batch JEE-12A",color:"bg-[#e7efff] text-[#3568e8]"},{time:"11:30 AM",name:"Class 11 · Mathematics",room:"Batch XI-M2",color:"bg-[#e8f7f1] text-[#27956d]"},{time:"02:00 PM",name:"NEET · Biology",room:"Batch NEET-04",color:"bg-[#fff1e7] text-[#d27c45]"},{time:"04:30 PM",name:"Class 10 · Science",room:"Batch X-S1",color:"bg-[#f1edff] text-[#8063c8]"}].map((item)=><div key={item.time} className="flex gap-3"><div className="w-[68px] pt-1 text-[10px] font-medium text-[#8995a7]">{item.time}</div><div className="min-w-0 flex-1 border-l-2 border-[#e8edf3] pl-3"><div className="text-xs font-semibold">{item.name}</div><div className="mt-1 text-[10px] text-[#8995a7]">{item.room}</div></div><span className={`h-fit rounded-md px-2 py-1 text-[9px] font-semibold ${item.color}`}>Scheduled</span></div>)}</div></div></div>
      <div className="mt-6 rounded-2xl border border-[#e8edf3] bg-white p-5"><div className="flex items-center justify-between"><div><div className="text-sm font-bold">Recent activity</div><div className="mt-1 text-xs text-[#8995a7]">Latest updates across your institute</div></div><button className="text-xs font-semibold text-[#3568e8]">View all</button></div><div className="mt-4 grid gap-4 md:grid-cols-3">{[{title:"New admission",desc:"Aarav Kumar was added to Class 12 · Science",time:"12 min ago",icon:Users},{title:"Fee payment recorded",desc:"₹8,500 received · Receipt #RC-0241",time:"48 min ago",icon:CreditCard},{title:"Attendance submitted",desc:"Batch JEE-12A · 28 students marked",time:"1 hr ago",icon:CheckCircle2}].map(({title,desc,time,icon:Icon})=><div key={title} className="flex gap-3 rounded-xl bg-[#f8fafd] p-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-[#5d77ac]"><Icon size={16}/></span><div><div className="text-xs font-semibold">{title}</div><div className="mt-1 text-[10px] leading-4 text-[#8995a7]">{desc}</div><div className="mt-2 text-[9px] text-[#a0aaba]">{time}</div></div></div>)}</div></div>
      <p className="mt-5 text-center text-[10px] text-[#a0aaba]">CoachingOS preview · Dashboard figures are illustrative sample data, not live institute records.</p>
      </div>
    </section>
  </main>;
}
