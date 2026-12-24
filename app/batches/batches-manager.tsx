"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Course = { id: string; name: string; code: string | null };
type Teacher = { id: string; full_name: string; subjects: string[] };
type Batch = {
  id: string; name: string; code: string | null; course_id: string | null;
  teacher_id: string | null; start_date: string | null; end_date: string | null;
  capacity: number | null; status: "active" | "completed" | "cancelled";
  days_of_week: string[]; start_time: string | null; end_time: string | null;
  created_at: string;
};

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const emptyForm = {
  name: "", code: "", course_id: "", teacher_id: "", start_date: "",
  end_date: "", capacity: "", status: "active", days_of_week: [] as string[],
  start_time: "", end_time: "",
};

function displayDate(value: string | null) {
  if (!value) return "Not set";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function BatchesManager({
  instituteId, initialBatches, courses, teachers,
}: {
  instituteId: string; initialBatches: Batch[]; courses: Course[]; teachers: Teacher[];
}) {
  const router = useRouter();
  const [batches, setBatches] = useState(initialBatches);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function startEdit(batch: Batch) {
    setEditingId(batch.id);
    setForm({
      name: batch.name, code: batch.code || "", course_id: batch.course_id || "",
      teacher_id: batch.teacher_id || "", start_date: batch.start_date || "",
      end_date: batch.end_date || "", capacity: batch.capacity?.toString() || "",
      status: batch.status, days_of_week: batch.days_of_week || [],
      start_time: batch.start_time?.slice(0, 5) || "", end_time: batch.end_time?.slice(0, 5) || "",
    });
    setError(""); setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null); setForm(emptyForm); setError(""); setSuccess("");
  }

  function toggleDay(day: string) {
    setForm(current => ({
      ...current,
      days_of_week: current.days_of_week.includes(day)
        ? current.days_of_week.filter(item => item !== day)
        : [...current.days_of_week, day],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setSuccess("");

    const name = form.name.trim();
    const capacity = form.capacity.trim() ? Number(form.capacity) : null;
    if (!name) { setError("Batch name is required."); setSaving(false); return; }
    if (capacity !== null && (!Number.isInteger(capacity) || capacity <= 0)) {
      setError("Capacity must be a whole number greater than zero."); setSaving(false); return;
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setError("End date cannot be earlier than start date."); setSaving(false); return;
    }
    if (form.start_time && form.end_time && form.end_time <= form.start_time) {
      setError("End time must be later than start time."); setSaving(false); return;
    }

    const payload = {
      institute_id: instituteId, name, code: form.code.trim() || null,
      course_id: form.course_id || null, teacher_id: form.teacher_id || null,
      start_date: form.start_date || null, end_date: form.end_date || null,
      capacity, status: form.status as Batch["status"],
      days_of_week: weekdays.filter(day => form.days_of_week.includes(day)),
      start_time: form.start_time || null, end_time: form.end_time || null,
    };

    const supabase = createClient();
    const selectFields = "id,name,code,course_id,teacher_id,start_date,end_date,capacity,status,days_of_week,start_time,end_time,created_at";
    const result = editingId
      ? await supabase.from("batches").update(payload).eq("id", editingId).eq("institute_id", instituteId).select(selectFields).maybeSingle()
      : await supabase.from("batches").insert(payload).select(selectFields).maybeSingle();

    if (result.error) {
      setError(result.error.code === "23505"
        ? "That batch code is already in use in this institute."
        : result.error.code === "23503"
          ? "The selected course or teacher is no longer available. Refresh and try again."
          : result.error.message || "Could not save the batch.");
      setSaving(false); return;
    }
    if (!result.data) {
      setError("The batch was not saved. Check your institute access and try again.");
      setSaving(false); return;
    }

    const saved = result.data as Batch;
    setBatches(current => editingId
      ? current.map(item => item.id === saved.id ? saved : item)
      : [saved, ...current]);
    setSuccess(editingId ? "Batch updated successfully." : "Batch created successfully.");
    setEditingId(null); setForm(emptyForm); setSaving(false); router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.35fr)]">
      <section className="h-fit rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-7">
        <h2 className="text-base font-bold">{editingId ? "Edit batch" : "Create a batch"}</h2>
        <p className="mb-5 mt-1 text-xs text-[#8995a7]">Create a student group and set its course, schedule and teacher.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-[#526078]">Batch name *
            <input required maxLength={120} value={form.name} onChange={e => setForm({...form,name:e.target.value})} placeholder="e.g. JEE Morning 2027" className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Batch code
            <input maxLength={40} value={form.code} onChange={e => setForm({...form,code:e.target.value})} placeholder="e.g. JEE-M-27" className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Course
            <select value={form.course_id} onChange={e => setForm({...form,course_id:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a]">
              <option value="">No course selected</option>
              {courses.map(course => <option key={course.id} value={course.id}>{course.name}{course.code ? ` · ${course.code}` : ""}</option>)}
            </select>
            {!courses.length && <span className="mt-1 block text-[10px] text-[#8995a7]">Create an active course first to assign one here.</span>}
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Teacher
            <select value={form.teacher_id} onChange={e => setForm({...form,teacher_id:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a]">
              <option value="">No teacher assigned</option>
              {teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.full_name}</option>)}
            </select>
            {!teachers.length && <span className="mt-1 block text-[10px] text-[#8995a7]">No active teachers yet. You can assign one later.</span>}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#526078]">Start date
              <input type="date" value={form.start_date} onChange={e => setForm({...form,start_date:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-xs font-normal text-[#17243a]" />
            </label>
            <label className="block text-xs font-semibold text-[#526078]">End date
              <input type="date" min={form.start_date || undefined} value={form.end_date} onChange={e => setForm({...form,end_date:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-xs font-normal text-[#17243a]" />
            </label>
          </div>
          <label className="block text-xs font-semibold text-[#526078]">Student capacity
            <input type="number" min="1" step="1" value={form.capacity} onChange={e => setForm({...form,capacity:e.target.value})} placeholder="e.g. 40" className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a]" />
          </label>
          <div>
            <div className="mb-2 text-xs font-semibold text-[#526078]">Class days</div>
            <div className="flex flex-wrap gap-2">
              {weekdays.map(day => <button key={day} type="button" aria-pressed={form.days_of_week.includes(day)} onClick={() => toggleDay(day)} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${form.days_of_week.includes(day) ? "border-[#3568e8] bg-[#edf3ff] text-[#3568e8]" : "border-[#dfe6ef] text-[#687386]"}`}>{day}</button>)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#526078]">Start time
              <input type="time" value={form.start_time} onChange={e => setForm({...form,start_time:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a]" />
            </label>
            <label className="block text-xs font-semibold text-[#526078]">End time
              <input type="time" value={form.end_time} onChange={e => setForm({...form,end_time:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] px-3 py-3 text-sm font-normal text-[#17243a]" />
            </label>
          </div>
          <label className="block text-xs font-semibold text-[#526078]">Status
            <select value={form.status} onChange={e => setForm({...form,status:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a]">
              <option value="active">Active</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
            </select>
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700">{success}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="rounded-xl bg-[#244b91] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1c3d78] disabled:opacity-60">{saving ? "Saving..." : editingId ? "Save changes" : "Create batch"}</button>
            {editingId && <button type="button" onClick={cancelEdit} className="rounded-xl border border-[#dfe6ef] px-4 py-3 text-sm font-semibold text-[#526078]">Cancel</button>}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3"><div><h2 className="text-base font-bold">Batch directory</h2><p className="mt-1 text-xs text-[#8995a7]">Batches created by this institute.</p></div><span className="rounded-xl border border-[#e2e8f0] px-3 py-2 text-xs font-semibold text-[#526078]">{batches.length} batches</span></div>
        {batches.length ? <div className="mt-5 space-y-3">{batches.map(batch => {
          const course = courses.find(item => item.id === batch.course_id);
          const teacher = teachers.find(item => item.id === batch.teacher_id);
          return <article key={batch.id} className="rounded-xl border border-[#edf0f5] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-[#17243a]">{batch.name}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${batch.status === "active" ? "bg-[#edf7f1] text-[#27734f]" : "bg-[#f1f3f6] text-[#687386]"}`}>{batch.status}</span></div>
                {batch.code && <p className="mt-1 text-[11px] text-[#8995a7]">Code: {batch.code}</p>}
                <p className="mt-2 text-xs text-[#687386]">{course?.name || "No course"} · {teacher?.full_name || "No teacher assigned"}</p>
                <p className="mt-1 text-xs text-[#687386]">{displayDate(batch.start_date)} – {displayDate(batch.end_date)} · Capacity: {batch.capacity ?? "Not set"}</p>
                <p className="mt-1 text-xs text-[#687386]">{batch.days_of_week.length ? batch.days_of_week.join(", ") : "Days not set"} · {batch.start_time && batch.end_time ? `${batch.start_time.slice(0,5)}–${batch.end_time.slice(0,5)}` : "Time not set"}</p>
              </div>
              <button type="button" onClick={() => startEdit(batch)} className="rounded-lg border border-[#dfe6ef] px-3 py-2 text-xs font-semibold text-[#526078] hover:bg-[#f5f7fb]">Edit</button>
            </div>
          </article>;
        })}</div> : <div className="mt-5 rounded-xl bg-[#f8fafd] p-8 text-center"><p className="text-sm font-semibold">No batches created</p><p className="mt-1 text-xs text-[#8995a7]">Create your first batch using the form.</p></div>}
      </section>
    </div>
  );
}
