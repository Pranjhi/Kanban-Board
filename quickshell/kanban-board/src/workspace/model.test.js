import {
  materialize,
  matchesTask,
  isOverdue,
  summarize,
  columnsFor,
  dropPatch,
  validSnapshot,
} from "./model";
const tasks = [
  {
    id: "a",
    title: "Search UI",
    status: "Todo",
    priority: 4,
    userId: "u1",
    tag: ["Feature"],
  },
  { id: "b", title: "API", status: "Done", priority: 2, userId: "u2" },
];
test("merges edits, creations and deletions without mutating API records", () => {
  expect(
    materialize(
      tasks,
      { a: { title: "Changed" } },
      [{ id: "c", title: "Created" }],
      ["b"],
    ).map((t) => t.title),
  ).toEqual(["Changed", "Created"]);
  expect(tasks[0].title).toBe("Search UI");
});
test("filters intersect and tags ignore case", () => {
  expect(matchesTask(tasks[0], "search", "4", "u1", "feature")).toBe(true);
  expect(matchesTask(tasks[0], "search", "2", "", "")).toBe(false);
});
test("overdue excludes finished tasks and due today", () => {
  const now = new Date(2026, 11, 3);
  expect(isOverdue({ ...tasks[0], dueDate: "2026-12-02" }, now)).toBe(true);
  expect(isOverdue({ ...tasks[1], dueDate: "2026-12-02" }, now)).toBe(false);
  expect(isOverdue({ ...tasks[0], dueDate: "2026-12-03" }, now)).toBe(false);
});
test("empty columns stay available and metrics are calculated", () => {
  expect(
    columnsFor(tasks, [], "status", "title").find((c) => c.id === "In progress")
      .tickets,
  ).toEqual([]);
  expect(summarize(tasks)).toMatchObject({ total: 2, done: 1, percent: 50 });
});
test("drop changes match the grouping", () => {
  expect(dropPatch("priority", "4")).toEqual({ priority: 4 });
  expect(dropPatch("user", "unassigned")).toEqual({ userId: "" });
  expect(dropPatch("status", "Done")).toEqual({ status: "Done" });
});
test("duplicate user names stay separate and rank controls custom order", () => {
  expect(
    columnsFor(
      tasks,
      [
        { id: "u1", name: "Alex" },
        { id: "u2", name: "Alex" },
      ],
      "user",
      "priority",
    ).filter((c) => c.name === "Alex"),
  ).toHaveLength(2);
  expect(
    columnsFor(
      [
        { ...tasks[0], rank: 10 },
        { ...tasks[1], status: "Todo", rank: 0 },
      ],
      [],
      "status",
      "manual",
    ).find((c) => c.id === "Todo").tickets[0].id,
  ).toBe("b");
});
test("malformed API records are rejected", () => {
  expect(validSnapshot({ tickets: [{ id: 7 }], users: [] })).toBe(false);
  expect(validSnapshot({ tickets: tasks, users: [] })).toBe(true);
});
