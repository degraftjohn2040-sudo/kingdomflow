import { ClipboardList } from "lucide-react";
import { setTaskStatus } from "@/app/actions/tasks";
import { TaskForm } from "@/components/task-form";
import { Badge, Button, Card, EmptyState, SectionHeader } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Tasks" };
export const dynamic = "force-dynamic";

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  assigned_to: string | null;
  branch_id: string | null;
};

const priorityTone: Record<string, "danger" | "warning" | "neutral"> = {
  high: "danger",
  medium: "warning",
  low: "neutral",
};

export default async function TasksPage() {
  const ctx = await requirePermission("task.view");
  const supabase = await createClient();
  const [{ data: tasks }, { data: branches }, { data: staff }] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, description, status, priority, due_date, assigned_to, branch_id")
      .eq("organization_id", ctx.activeOrg.id)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(100),
    supabase.from("branches").select("id, name").eq("organization_id", ctx.activeOrg.id).order("name"),
    supabase
      .from("organization_memberships")
      .select("user_id, full_name")
      .eq("organization_id", ctx.activeOrg.id)
      .eq("status", "active"),
  ]);
  const rows = (tasks ?? []) as Task[];
  const canManage = ctx.permissions.includes("task.manage");
  const today = new Date().toISOString().slice(0, 10);
  const open = rows.filter((task) => task.status === "open" || task.status === "in_progress");
  const overdue = open.filter((task) => task.due_date && task.due_date < today);
  const branchName = new Map((branches ?? []).map((branch) => [branch.id, branch.name]));
  const staffName = new Map((staff ?? []).map((person) => [person.user_id, person.full_name || "Team member"]));

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Ministry tasks"
        description="Keep practical work visible, assigned and moving across your branches."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4"><p className="text-xs text-ink-500">Open tasks</p><p className="font-display text-2xl font-semibold">{open.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-ink-500">Overdue</p><p className="font-display text-2xl font-semibold text-red-600">{overdue.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-ink-500">Completed</p><p className="font-display text-2xl font-semibold text-emerald-600">{rows.filter((task) => task.status === "done").length}</p></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="p-0">
          <h2 className="px-5 py-4 font-display text-lg font-semibold">Team queue</h2>
          {rows.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState icon={<ClipboardList className="h-8 w-8" />} title="No tasks yet" description="Add a task to coordinate ministry work and follow through." />
            </div>
          ) : (
            <ul className="divide-y divide-ink-100">
              {rows.map((task) => {
                const isOverdue = !!task.due_date && task.due_date < today && task.status !== "done" && task.status !== "cancelled";
                return (
                  <li key={task.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-800">
                        {task.title}
                        <Badge tone={priorityTone[task.priority] ?? "neutral"}>{task.priority}</Badge>
                        <Badge tone={task.status === "done" ? "success" : task.status === "in_progress" ? "warning" : "info"}>{task.status.replace("_", " ")}</Badge>
                      </p>
                      <p className="mt-1 text-xs text-ink-500">
                        {task.assigned_to ? staffName.get(task.assigned_to) ?? "Team member" : "Unassigned"}
                        {task.branch_id ? ` · ${branchName.get(task.branch_id) ?? "Branch"}` : " · All branches"}
                        {task.due_date ? ` · Due ${formatDate(task.due_date, ctx.activeOrg.timezone)}` : ""}
                        {isOverdue ? " · Overdue" : ""}
                      </p>
                      {task.description ? <p className="mt-2 text-sm text-ink-600">{task.description}</p> : null}
                    </div>
                    {canManage && task.status !== "done" && task.status !== "cancelled" ? (
                      <form action={setTaskStatus} className="flex gap-2">
                        <input type="hidden" name="id" value={task.id} />
                        {task.status === "open" ? (
                          <Button name="status" value="in_progress" type="submit" size="sm" variant="secondary">Start</Button>
                        ) : null}
                        <Button name="status" value="done" type="submit" size="sm">Complete</Button>
                      </form>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="font-display text-lg font-semibold">New task</h2>
          <p className="mb-4 mt-1 text-xs text-ink-500">Give each task an owner and due date so the next step is clear.</p>
          {canManage ? (
            <TaskForm
              branches={(branches ?? []).map((branch) => ({ id: branch.id, name: branch.name }))}
              staff={(staff ?? []).map((person) => ({ id: person.user_id, name: person.full_name || "Team member" }))}
            />
          ) : (
            <EmptyState title="Read-only access" description="Ask an administrator for task management permission." />
          )}
        </Card>
      </div>
    </div>
  );
}
