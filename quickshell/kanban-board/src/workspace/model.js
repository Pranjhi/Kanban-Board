export const STATUSES = ["Backlog", "Todo", "In progress", "Done", "Canceled"];
export const PRIORITIES = ["No priority", "Low", "Medium", "High", "Urgent"];
export const STORAGE_KEY = "tandem.workspace.v1";
export function readSaved(key, fallback) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return data === null ? fallback : data;
  } catch {
    return fallback;
  }
}
export function validTask(task) {
  return (
    task &&
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    task.title.trim() &&
    typeof task.status === "string" &&
    Number.isInteger(task.priority) &&
    task.priority >= 0 &&
    task.priority <= 4
  );
}
export function validSnapshot(data) {
  return (
    data &&
    Array.isArray(data.tickets) &&
    data.tickets.every(validTask) &&
    Array.isArray(data.users) &&
    data.users.every(
      (u) => typeof u.id === "string" && typeof u.name === "string",
    )
  );
}
export function materialize(base, edits, created, deleted) {
  const removed = new Set(deleted);
  return [
    ...base.map((task) => ({ ...task, ...edits[task.id], id: task.id })),
    ...created,
  ].filter((t) => !removed.has(t.id));
}
export function matchesTask(task, query, priority, assignee, tag) {
  const haystack =
    `${task.id} ${task.title} ${(task.tag || []).join(" ")} ${task.description || ""}`.toLowerCase();
  return (
    haystack.includes(query.toLowerCase().trim()) &&
    (priority === "" || task.priority === Number(priority)) &&
    (!assignee || task.userId === assignee) &&
    (!tag ||
      (task.tag || []).some((t) => t.toLowerCase() === tag.toLowerCase()))
  );
}
export function isOverdue(task, now = new Date()) {
  if (!task.dueDate || ["Done", "Canceled"].includes(task.status)) return false;
  return (
    task.dueDate <
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
  );
}
export function summarize(tickets) {
  const done = tickets.filter((t) => t.status === "Done").length;
  return {
    total: tickets.length,
    done,
    active: tickets.filter((t) => t.status === "In progress").length,
    blocked: tickets.filter(
      (t) => t.blocked && !["Done", "Canceled"].includes(t.status),
    ).length,
    overdue: tickets.filter((t) => isOverdue(t)).length,
    percent: tickets.length ? Math.round((done / tickets.length) * 100) : 0,
  };
}
export function columnsFor(tickets, users, grouping, sorting) {
  let groups =
    grouping === "status"
      ? STATUSES.map((name) => ({ id: name, name }))
      : grouping === "priority"
        ? [4, 3, 2, 1, 0].map((n) => ({ id: String(n), name: PRIORITIES[n] }))
        : [
            ...users.map((u) => ({ id: u.id, name: u.name })),
            { id: "unassigned", name: "Unassigned" },
          ];
  for (const t of tickets) {
    const id =
      grouping === "status"
        ? t.status
        : grouping === "priority"
          ? String(t.priority)
          : t.userId || "unassigned";
    if (!groups.some((g) => g.id === id)) groups.push({ id, name: id });
  }
  return groups.map((g) => ({
    ...g,
    tickets: tickets
      .filter(
        (t) =>
          (grouping === "status"
            ? t.status
            : grouping === "priority"
              ? String(t.priority)
              : t.userId || "unassigned") === g.id,
      )
      .sort((a, b) =>
        sorting === "title"
          ? a.title.localeCompare(b.title)
          : sorting === "manual"
            ? (a.rank || 0) - (b.rank || 0) || a.title.localeCompare(b.title)
            : b.priority - a.priority || a.title.localeCompare(b.title),
      ),
  }));
}
export function dropPatch(grouping, columnId) {
  if (grouping === "status") return { status: columnId };
  if (grouping === "priority") return { priority: Number(columnId) };
  return { userId: columnId === "unassigned" ? "" : columnId };
}
