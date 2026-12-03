import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from "@testing-library/react";
import App from "./App";
const data = {
  users: [
    { id: "u1", name: "Alice" },
    { id: "u2", name: "Bob" },
  ],
  tickets: [
    {
      id: "a",
      title: "Alpha",
      priority: 1,
      userId: "u1",
      status: "Todo",
      tag: ["Feature"],
    },
    { id: "b", title: "Zulu", priority: 4, userId: "u2", status: "Done" },
  ],
};
beforeEach(() => {
  localStorage.clear();
  global.fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, json: async () => data });
  window.matchMedia = jest.fn().mockReturnValue({ matches: false });
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});
async function ready() {
  render(<App />);
  await screen.findByRole("heading", { name: "Alpha", level: 3 });
}
test("groups and sorts loaded API tasks", async () => {
  await ready();
  fireEvent.change(screen.getByLabelText("Grouping"), {
    target: { value: "user" },
  });
  expect(
    within(screen.getByRole("region", { name: "Alice" })).getByRole("heading", {
      name: "Alpha",
    }),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Grouping"), {
    target: { value: "priority" },
  });
  expect(screen.getByRole("region", { name: "Urgent" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Ordering"), {
    target: { value: "title" },
  });
  expect(screen.getByLabelText("Ordering")).toHaveValue("title");
});
test("intersects search and priority filtering", async () => {
  await ready();
  fireEvent.change(screen.getByLabelText("Search tasks"), {
    target: { value: "alpha" },
  });
  expect(
    screen.queryByRole("heading", { name: "Zulu", level: 3 }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Filters/ }));
  fireEvent.change(screen.getByLabelText("Priority"), {
    target: { value: "4" },
  });
  expect(
    screen.queryByRole("heading", { name: "Alpha", level: 3 }),
  ).not.toBeInTheDocument();
});
test("creates a task and saves it locally", async () => {
  await ready();
  fireEvent.click(screen.getAllByRole("button", { name: "New task" })[0]);
  const dialog = screen.getByRole("dialog", { name: "Create a task" });
  fireEvent.change(within(dialog).getByLabelText("Task title"), {
    target: { value: "Real task" },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Create task" }));
  expect(
    await screen.findByRole("heading", { name: "Real task", level: 3 }),
  ).toBeInTheDocument();
  expect(
    JSON.parse(localStorage.getItem("tandem.workspace.v1")).created[0].title,
  ).toBe("Real task");
});
test("edits status, subtasks, comments and confirms deletion", async () => {
  await ready();
  fireEvent.click(screen.getByRole("button", { name: /Alpha/ }));
  const d = screen.getByRole("dialog", { name: "a" });
  fireEvent.change(within(d).getByLabelText("Status"), {
    target: { value: "In progress" },
  });
  fireEvent.change(within(d).getByLabelText("New subtask"), {
    target: { value: "Test this" },
  });
  fireEvent.click(within(d).getByRole("button", { name: "Add subtask" }));
  expect(within(d).getByText("Test this")).toBeInTheDocument();
  fireEvent.change(within(d).getByLabelText("Comment"), {
    target: { value: "A useful note" },
  });
  fireEvent.click(within(d).getByRole("button", { name: "Post comment" }));
  expect(within(d).getByText("A useful note")).toBeInTheDocument();
  fireEvent.click(within(d).getByRole("button", { name: "Delete task" }));
  expect(
    within(d).getByText("Delete this task from your local board?"),
  ).toBeInTheDocument();
  fireEvent.click(within(d).getByRole("button", { name: "Delete task" }));
  expect(
    screen.queryByRole("heading", { name: "Alpha", level: 3 }),
  ).not.toBeInTheDocument();
});
test("keyboard command palette navigates and theme changes", async () => {
  await ready();
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  const d = screen.getByRole("dialog", { name: "Search your workspace" });
  fireEvent.change(within(d).getByLabelText("Command search"), {
    target: { value: "Go to Timeline" },
  });
  fireEvent.keyDown(within(d).getByLabelText("Command search"), {
    key: "Enter",
  });
  expect(screen.getByText("A clear calendar")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
  expect(document.documentElement.dataset.theme).toBe("dark");
});
test("assistant is labelled demo and summarizes actual totals", async () => {
  await ready();
  fireEvent.click(screen.getByRole("button", { name: /Assistant DEMO/i }));
  expect(screen.getByText("Demo mode · no AI connected")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Run demo assistant" }));
  expect(await screen.findByText(/1 of 2 tasks complete/)).toBeInTheDocument();
});
test("failed HTTP fetch can retry", async () => {
  fetch.mockResolvedValueOnce({ ok: false });
  render(<App />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Unable to load tickets",
  );
  fireEvent.click(screen.getByRole("button", { name: "Retry loading" }));
  expect(
    await screen.findByRole("heading", { name: "Alpha", level: 3 }),
  ).toBeInTheDocument();
});
test("malformed API response produces an error", async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => ({}) });
  render(<App />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "unexpected response",
  );
});
test("edits survive remount and fresh API fetch", async () => {
  const view = render(<App />);
  await screen.findByRole("heading", { name: "Alpha", level: 3 });
  fireEvent.click(screen.getByRole("button", { name: /Alpha/ }));
  fireEvent.change(
    within(screen.getByRole("dialog")).getByLabelText("Status"),
    { target: { value: "Done" } },
  );
  view.unmount();
  render(<App />);
  await screen.findByText("Saved on this device");
  await waitFor(() =>
    expect(
      JSON.parse(localStorage.getItem("tandem.workspace.v1")).edits.a.status,
    ).toBe("Done"),
  );
  expect(
    await within(screen.getByRole("region", { name: "Done" })).findByRole(
      "heading",
      { name: "Alpha", level: 3 },
    ),
  ).toBeInTheDocument();
});
test("unmount aborts fetch", () => {
  let signal;
  fetch.mockImplementation((url, options) => {
    signal = options.signal;
    return new Promise(() => {});
  });
  const { unmount } = render(<App />);
  unmount();
  expect(signal.aborted).toBe(true);
});

test("Escape saves focused task drafts and prevents overlapping command dialogs", async () => {
  await ready();
  fireEvent.click(screen.getByRole("button", { name: /Alpha/ }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Description"), {
    target: { value: "Keep this draft" },
  });
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  fireEvent.keyDown(within(dialog).getByLabelText("Description"), {
    key: "Escape",
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(
    JSON.parse(localStorage.getItem("tandem.workspace.v1")).edits.a.description,
  ).toBe("Keep this draft");
});
test("backdrop dismissal commits a focused title draft", async () => {
  await ready();
  fireEvent.click(screen.getByRole("button", { name: /Alpha/ }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Task title"), {
    target: { value: "Revised task" },
  });
  fireEvent.mouseDown(screen.getByTestId("dialog-backdrop"));
  expect(
    await screen.findByRole("heading", { name: "Revised task", level: 3 }),
  ).toBeInTheDocument();
});
