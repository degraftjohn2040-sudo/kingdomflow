"use client";

import { useActionState } from "react";
import { createTask } from "@/app/actions/tasks";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";

type Option = { id: string; name: string };

export function TaskForm({ branches, staff }: { branches: Option[]; staff: Option[] }) {
  const [state, action, pending] = useActionState(createTask, null);

  return (
    <form action={action} className="space-y-3">
      {state?.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <Field label="Task" htmlFor="task-title" error={state?.fieldErrors?.title}>
        <Input id="task-title" name="title" required placeholder="Prepare the Sunday welcome team" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Assigned to" htmlFor="task-assignee">
          <Select id="task-assignee" name="assigned_to" defaultValue="">
            <option value="">Me</option>
            {staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
          </Select>
        </Field>
        <Field label="Branch" htmlFor="task-branch">
          <Select id="task-branch" name="branch_id" defaultValue="">
            <option value="">All branches</option>
            {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="task-priority">
          <Select id="task-priority" name="priority" defaultValue="medium">
            <option value="low">Low</option>
            <option value="medium">Normal</option>
            <option value="high">High</option>
          </Select>
        </Field>
        <Field label="Due date" htmlFor="task-due-date" error={state?.fieldErrors?.due_date}>
          <Input id="task-due-date" name="due_date" type="date" />
        </Field>
      </div>
      <Field label="Notes" htmlFor="task-description">
        <Textarea id="task-description" name="description" rows={3} placeholder="Add any useful context…" />
      </Field>
      <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create task"}</Button>
    </form>
  );
}
