"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Course = {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  duration_months: number | null;
  fee_amount: number;
  is_active: boolean;
  created_at: string;
};

const emptyForm = {
  name: "",
  code: "",
  description: "",
  duration_months: "",
  fee_amount: "0",
};

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function CoursesManager({
  instituteId,
  initialCourses,
}: {
  instituteId: string;
  initialCourses: Course[];
}) {
  const router = useRouter();
  const [courses, setCourses] = useState(initialCourses);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function startEdit(course: Course) {
    setEditingId(course.id);
    setForm({
      name: course.name,
      code: course.code || "",
      description: course.description || "",
      duration_months: course.duration_months?.toString() || "",
      fee_amount: String(course.fee_amount ?? 0),
    });
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const name = form.name.trim();
    const code = form.code.trim() || null;
    const description = form.description.trim() || null;
    const duration = form.duration_months.trim() ? Number(form.duration_months) : null;
    const fee = Number(form.fee_amount);

    if (!name) {
      setError("Course name is required.");
      setSaving(false);
      return;
    }
    if (duration !== null && (!Number.isInteger(duration) || duration <= 0)) {
      setError("Duration must be a whole number of months greater than zero.");
      setSaving(false);
      return;
    }
    if (!Number.isFinite(fee) || fee < 0) {
      setError("Enter a valid non-negative course fee.");
      setSaving(false);
      return;
    }

    const supabase = createClient();
    const payload = {
      institute_id: instituteId,
      name,
      code,
      description,
      duration_months: duration,
      fee_amount: fee,
    };

    const result = editingId
      ? await supabase.from("courses").update(payload).eq("id", editingId).eq("institute_id", instituteId).select("id,name,code,description,duration_months,fee_amount,is_active,created_at").maybeSingle()
      : await supabase.from("courses").insert(payload).select("id,name,code,description,duration_months,fee_amount,is_active,created_at").maybeSingle();

    if (result.error) {
      setError(result.error.code === "23505"
        ? "That course code is already being used in this institute."
        : result.error.message || "Could not save the course. Please try again.");
      setSaving(false);
      return;
    }
    if (!result.data) {
      setError("The course was not saved. Check your institute access and try again.");
      setSaving(false);
      return;
    }

    const savedCourse = result.data as Course;
    setCourses((current) => editingId
      ? current.map((course) => course.id === savedCourse.id ? savedCourse : course)
      : [savedCourse, ...current]);
    setSuccess(editingId ? "Course updated successfully." : "Course created successfully.");
    setEditingId(null);
    setForm(emptyForm);
    setSaving(false);
    router.refresh();
  }

  async function toggleStatus(course: Course) {
    setUpdatingId(course.id);
    setError("");
    setSuccess("");
    const supabase = createClient();
    const { data, error: updateError } = await supabase
      .from("courses")
      .update({ is_active: !course.is_active })
      .eq("id", course.id)
      .eq("institute_id", instituteId)
      .select("id")
      .maybeSingle();

    if (updateError || !data) {
      setError(updateError?.message || "Course status was not changed. Check your access and try again.");
      setUpdatingId(null);
      return;
    }
    setCourses((current) => current.map((item) =>
      item.id === course.id ? { ...item, is_active: !course.is_active } : item
    ));
    setSuccess(course.is_active ? "Course deactivated." : "Course activated.");
    setUpdatingId(null);
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.4fr)]">
      <section className="h-fit rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-7">
        <h2 className="text-base font-bold">{editingId ? "Edit course" : "Create a course"}</h2>
        <p className="mb-5 mt-1 text-xs text-[#8995a7]">Set the course details and fee charged by your institute.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-[#526078]">Course name *
            <input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. JEE Foundation" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Course code
            <input maxLength={40} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="e.g. JEE-FOUND" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
          </label>
          <label className="block text-xs font-semibold text-[#526078]">Description
            <textarea rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What will students learn?" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#526078]">Duration (months)
              <input type="number" min="1" step="1" value={form.duration_months} onChange={(e) => setForm({ ...form, duration_months: e.target.value })} placeholder="e.g. 12" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
            </label>
            <label className="block text-xs font-semibold text-[#526078]">Course fee (₹) *
              <input required type="number" min="0" step="0.01" value={form.fee_amount} onChange={(e) => setForm({ ...form, fee_amount: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
            </label>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700">{success}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="rounded-xl bg-[#244b91] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1c3d78] disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? "Saving..." : editingId ? "Save changes" : "Create course"}
            </button>
            {editingId && <button type="button" onClick={cancelEdit} className="rounded-xl border border-[#dfe6ef] px-4 py-3 text-sm font-semibold text-[#526078] hover:bg-[#f5f7fb]">Cancel</button>}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#e8edf3] bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-base font-bold">Course catalogue</h2><p className="mt-1 text-xs text-[#8995a7]">Only courses belonging to this institute are shown.</p></div>
          <span className="rounded-xl border border-[#e2e8f0] px-3 py-2 text-xs font-semibold text-[#526078]">{courses.length} courses</span>
        </div>
        {courses.length ? (
          <div className="mt-5 space-y-3">
            {courses.map((course) => (
              <article key={course.id} className="rounded-xl border border-[#edf0f5] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-[#17243a]">{course.name}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${course.is_active ? "bg-[#edf7f1] text-[#27734f]" : "bg-[#f1f3f6] text-[#687386]"}`}>{course.is_active ? "Active" : "Inactive"}</span></div>
                    {course.code && <p className="mt-1 text-[11px] text-[#8995a7]">Code: {course.code}</p>}
                    {course.description && <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#687386]">{course.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#687386]"><span className="font-semibold text-[#17243a]">{money(Number(course.fee_amount))}</span><span>{course.duration_months ? `${course.duration_months} months` : "Duration not set"}</span></div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => startEdit(course)} className="rounded-lg border border-[#dfe6ef] px-3 py-2 text-xs font-semibold text-[#526078] hover:bg-[#f5f7fb]">Edit</button>
                    <button type="button" disabled={updatingId === course.id} onClick={() => toggleStatus(course)} className="rounded-lg border border-[#dfe6ef] px-3 py-2 text-xs font-semibold text-[#526078] hover:bg-[#f5f7fb] disabled:opacity-50">{updatingId === course.id ? "Updating..." : course.is_active ? "Deactivate" : "Activate"}</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : <div className="mt-5 rounded-xl bg-[#f8fafd] p-8 text-center"><p className="text-sm font-semibold">No courses created</p><p className="mt-1 text-xs text-[#8995a7]">Create your first course using the form.</p></div>}
      </section>
    </div>
  );
}
