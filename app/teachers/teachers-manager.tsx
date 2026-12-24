"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Teacher = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  subjects: string[];
  joining_date: string | null;
  status: "active" | "inactive";
  created_at: string;
};

const emptyForm = { full_name: "", phone: "", email: "", subjects: "", joining_date: "", status: "active" as "active" | "inactive" };

function displayDate(value: string | null) {
  if (!value) return "Not set";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function TeachersManager({ instituteId, initialTeachers }: { instituteId: string; initialTeachers: Teacher[] }) {
  const router = useRouter();
  const [teachers, setTeachers] = useState(initialTeachers);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function startEdit(teacher: Teacher) {
    setEditingId(teacher.id);
    setForm({
      full_name: teacher.full_name, phone: teacher.phone || "", email: teacher.email || "",
      subjects: teacher.subjects.join(", "), joining_date: teacher.joining_date || "", status: teacher.status,
    });
    setError(""); setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null); setForm(emptyForm); setError(""); setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setSuccess("");
    const fullName = form.full_name.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const subjects = [...new Set(form.subjects.split(",").map(item => item.trim()).filter(Boolean))];

    if (!fullName) { setError("Teacher name is required."); setSaving(false); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("Enter a valid email address."); setSaving(false); return; }
    if (phone && !/^[+\d][\d\s()-]{6,19}$/.test(phone)) { setError("Enter a valid phone number."); setSaving(false); return; }

    const payload = {
      institute_id: instituteId, full_name: fullName, phone: phone || null,
      email: email || null, subjects, joining_date: form.joining_date || null,
      status: form.status,
    };
    const supabase = createClient();
    const fields = "id,full_name,phone,email,subjects,joining_date,status,created_at";
    const result = editingId
      ? await supabase.from("teachers").update(payload).eq("id", editingId).eq("institute_id", instituteId).select(fields).maybeSingle()
      : await supabase.from("teachers").insert(payload).select(fields).maybeSingle();

    if (result.error) {
      setError(result.error.code === "23505" ? "A teacher with this linked account already exists in this institute." : result.error.message || "Could not save teacher.");
      setSaving(false); return;
    }
    if (!result.data) {
      setError("The teacher was not saved. Check your institute access and try again.");
      setSaving(false); return;
    }

    const saved = result.data as Teacher;
    setTeachers(current => editingId
      ? current.map(item => item.id === saved.id ? saved : item)
      : [saved, ...current]);
    setSuccess(editingId ? "Teacher profile updated." : "Teacher added successfully.");
    setEditingId(null); setForm(emptyForm); setSaving(false); router.refresh();
  }

  const activeCount = teachers.filter(teacher => teacher.status === "active").length;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.35fr)]">
      <section className="h-fit rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-7">
        <h2 className="text-base font-bold">{editingId ? "Edit teacher" : "Add a teacher"}</h2>
        <p className="mb-5 mt-1 text-xs text-[#8995a7]">Store instructor contact details and the subjects they teach.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-[#526078]">Full name *
            <input required maxLength={120} value={form.full_name} onChange={e => setForm({...form,full_name:e.target.value})} placeholder="e.g. Amit Kumar" className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Phone number
            <input type="tel" maxLength={20} value={form.phone} onChange={e => setForm({...form,phone:e.target.value})} placeholder="e.g. +91 98765 43210" className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a]" />
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Email
            <input type="email" maxLength={254} value={form.email} onChange={e => setForm({...form,email:e.target.value})} placeholder="teacher@example.com" className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a]" />
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Subjects
            <input maxLength={300} value={form.subjects} onChange={e => setForm({...form,subjects:e.target.value})} placeholder="Physics, Mathematics" className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a]" />
            <span className="mt-1 block text-[10px] font-normal text-[#8995a7]">Separate multiple subjects with commas.</span>
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Joining date
            <input type="date" value={form.joining_date} onChange={e => setForm({...form,joining_date:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a]" />
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Status
            <select value={form.status} onChange={e => setForm({...form,status:e.target.value as "active" | "inactive"})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a]">
              <option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700">{success}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="rounded-xl bg-[#244b91] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1c3d78] disabled:opacity-60">{saving ? "Saving..." : editingId ? "Save changes" : "Add teacher"}</button>
            {editingId && <button type="button" onClick={cancelEdit} className="rounded-xl border border-[#dfe6ef] px-4 py-3 text-sm font-semibold text-[#526078]">Cancel</button>}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-base font-bold">Teacher directory</h2><p className="mt-1 text-xs text-[#8995a7]">Instructor records for this institute.</p></div>
          <div className="flex gap-2"><span className="rounded-xl border border-[#e2e8f0] px-3 py-2 text-xs font-semibold text-[#526078]">{teachers.length} total</span><span className="rounded-xl border border-[#d7eadf] bg-[#f0f8f3] px-3 py-2 text-xs font-semibold text-[#27734f]">{activeCount} active</span></div>
        </div>
        {teachers.length ? <div className="mt-5 space-y-3">{teachers.map(teacher => (
          <article key={teacher.id} className="rounded-xl border border-[#edf0f5] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-[#17243a]">{teacher.full_name}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${teacher.status === "active" ? "bg-[#edf7f1] text-[#27734f]" : "bg-[#f1f3f6] text-[#687386]"}`}>{teacher.status}</span></div>
                <p className="mt-2 text-xs text-[#687386]">{teacher.phone || "No phone"}{teacher.email ? ` · ${teacher.email}` : ""}</p>
                <p className="mt-1 text-xs text-[#687386]">Subjects: {teacher.subjects.length ? teacher.subjects.join(", ") : "Not specified"}</p>
                <p className="mt-1 text-xs text-[#8995a7]">Joined: {displayDate(teacher.joining_date)}</p>
              </div>
              <button type="button" onClick={() => startEdit(teacher)} className="rounded-lg border border-[#dfe6ef] px-3 py-2 text-xs font-semibold text-[#526078] hover:bg-[#f5f7fb]">Edit</button>
            </div>
          </article>
        ))}</div> : <div className="mt-5 rounded-xl bg-[#f8fafd] p-8 text-center"><p className="text-sm font-semibold">No teachers added</p><p className="mt-1 text-xs text-[#8995a7]">Add the first instructor using the form.</p></div>}
      </section>
    </div>
  );
}
