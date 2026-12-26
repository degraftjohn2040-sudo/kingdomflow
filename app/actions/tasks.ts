"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth";
import { taskSchema, zodFieldErrors } from "@/lib/validation";
import { FAIL, OK, toUserMessage, type FormState } from "@/lib/errors";

export async function createTask(_prev: FormState | null, formData: FormData): Promise<FormState> {
  const ctx = await requirePermission("task.manage");
  const parsed = taskSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    assigned_to: formData.get("assigned_to") ?? "",
    branch_id: formData.get("branch_id") ?? "",
    priority: formData.get("priority") ?? "medium",
    due_date: formData.get("due_date") ?? "",
  });
  if (!parsed.success) return FAIL("Please check the highlighted fields", zodFieldErrors(parsed.error));

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({
    organization_id: ctx.activeOrg.id,
    title: parsed.data.title,
    description: parsed.data.description,
    assigned_to: parsed.data.assigned_to || ctx.user.id,
    branch_id: parsed.data.branch_id || null,
    priority: parsed.data.priority,
    due_date: parsed.data.due_date || null,
    status: "open",
    created_by: ctx.user.id,
  });
  if (error) return FAIL(toUserMessage(error, "We could not create this task."));

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return OK("Task created.");
}

export async function setTaskStatus(formData: FormData) {
  const ctx = await requirePermission("task.manage");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !["open", "in_progress", "done", "cancelled"].includes(status)) {
    throw new Error("Unknown task or status");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("organization_id", ctx.activeOrg.id);
  if (error) throw new Error(toUserMessage(error, "We could not update this task."));

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}
