"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function StudentForm({ instituteId }: { instituteId: string }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const formData = new FormData(form);
    const payload = {
      institute_id: instituteId,
      admission_no: String(formData.get("admission_no") || "").trim(),
      full_name: String(formData.get("full_name") || "").trim(),
      phone: String(formData.get("phone") || "").trim() || null,
      email: String(formData.get("email") || "").trim() || null,
      guardian_name: String(formData.get("guardian_name") || "").trim() || null,
      guardian_phone: String(formData.get("guardian_phone") || "").trim() || null,
      status: "active",
    };

    if (!payload.admission_no || !payload.full_name) {
      setError("Student name and admission number are required.");
      setSaving(false);
      return;
    }

    const supabase = createClient();
    const { error: insertError } = await supabase.from("students").insert(payload);

    if (insertError) {
      setError(insertError.code === "23505"
        ? "That admission number is already in use in this institute."
        : insertError.message || "Could not save the student. Please try again.");
      setSaving(false);
      return;
    }

    form.reset();
    setSuccess("Student added successfully.");
    setSaving(false);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-[#526078]">Student full name *
          <input name="full_name" required maxLength={120} placeholder="e.g. Aarav Sharma" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
        </label>
        <label className="block text-xs font-semibold text-[#526078]">Admission number *
          <input name="admission_no" required maxLength={40} placeholder="e.g. BF-2026-001" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
        </label>
        <label className="block text-xs font-semibold text-[#526078]">Student phone
          <input name="phone" type="tel" maxLength={20} placeholder="Phone number" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
        </label>
        <label className="block text-xs font-semibold text-[#526078]">Email
          <input name="email" type="email" maxLength={255} placeholder="student@example.com" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
        </label>
        <label className="block text-xs font-semibold text-[#526078]">Parent / guardian name
          <input name="guardian_name" maxLength={120} placeholder="Guardian full name" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
        </label>
        <label className="block text-xs font-semibold text-[#526078]">Guardian phone
          <input name="guardian_phone" type="tel" maxLength={20} placeholder="Guardian phone number" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white px-3 py-3 text-sm font-normal text-[#17243a] outline-none focus:border-[#3568e8]" />
        </label>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {success && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700">{success}</p>}

      <button type="submit" disabled={saving} className="rounded-xl bg-[#244b91] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1c3d78] disabled:cursor-not-allowed disabled:opacity-60">
        {saving ? "Saving student..." : "Add student"}
      </button>
    </form>
  );
}
