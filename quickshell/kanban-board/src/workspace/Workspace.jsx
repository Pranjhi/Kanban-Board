import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard,
  CheckSquare,
  Columns3,
  CalendarDays,
  BarChart3,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  Sun,
  Moon,
  Sparkles,
  Crosshair,
  X,
  ArrowUpRight,
  Check,
  Command,
  Menu,
  WifiOff,
  FolderKanban,
  ArrowLeft,
  RotateCcw,
  CircleHelp,
} from "lucide-react";
import useWorkspace from "./useWorkspace";
import { columnsFor, readSaved, matchesTask, PRIORITIES } from "./model";
import { Avatar, Surface } from "./UI";
import Board from "./Board";
import TaskDetail, { TaskCreate } from "./TaskDetail";
import { Overview, TaskList, Timeline, Analytics, Pulse } from "./Views";
import { assist } from "./Assistant";
const NAV = [
  ["Overview", LayoutDashboard],
  ["My tasks", CheckSquare],
  ["Board", Columns3],
  ["Timeline", CalendarDays],
  ["Analytics", BarChart3],
];
const initialPrefs = {
  theme: "light",
  view: "Board",
  grouping: "status",
  sorting: "priority",
  collapsed: false,
  actor: "",
  name: "Product workspace",
  columns: [],
};
function safePrefs() {
  const saved = readSaved("tandem.preferences.v1", {});
  return {
    ...initialPrefs,
    ...saved,
    view: NAV.some(([n]) => n === saved?.view) ? saved.view : "Board",
    theme: saved?.theme === "dark" ? "dark" : "light",
    grouping: ["status", "user", "priority"].includes(saved?.grouping)
      ? saved.grouping
      : "status",
    sorting: ["title", "priority", "manual"].includes(saved?.sorting)
      ? saved.sorting
      : "priority",
    columns: Array.isArray(saved?.columns) ? saved.columns : [],
  };
}
export default function Workspace() {
  const w = useWorkspace();
  const [prefs, setPrefs] = useState(safePrefs);
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("");
  const [assignee, setAssignee] = useState("");
  const [tag, setTag] = useState("");
  const [filters, setFilters] = useState(false);
  const [focus, setFocus] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [menu, setMenu] = useState("");
  const [detail, setDetail] = useState(null);
  const [creating, setCreating] = useState(null);
  const [command, setCommand] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [assistant, setAssistant] = useState(null);
  const [result, setResult] = useState(null);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [seen, setSeen] = useState(() => readSaved("tandem.seen.v1", ""));
  const [help, setHelp] = useState(false);
  const [prefError, setPrefError] = useState("");
  const toastId = useRef(null);
  const inputRef = useRef(null);
  const preference = (patch) => setPrefs((p) => ({ ...p, ...patch }));
  const notify = (message) => {
    setToast(message);
    clearTimeout(toastId.current);
    toastId.current = setTimeout(() => setToast(""), 3600);
  };
  useEffect(() => () => clearTimeout(toastId.current), []);
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.style.colorScheme = prefs.theme;
    try {
      localStorage.setItem("tandem.preferences.v1", JSON.stringify(prefs));
      setPrefError("");
    } catch {
      setPrefError("Preferences could not be saved in this browser.");
    }
  }, [prefs]);
  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const dialog = document.querySelector('[role="dialog"]');
        if (
          dialog &&
          dialog.getAttribute("aria-label") !== "Search your workspace"
        )
          return;
        setCommand((c) => !c);
        setMenu("");
      }
      if (e.key === "Escape") {
        setMenu("");
        setMobileNav(false);
        setFilters(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const actor = w.users.find((u) => u.id === prefs.actor) || w.users[0];
  const actorId = actor?.id || "";
  const visible = useMemo(
    () =>
      w.tickets.filter(
        (t) =>
          matchesTask(t, query, priority, assignee, tag) &&
          (!(focus || prefs.view === "My tasks") || t.userId === actorId),
      ),
    [w.tickets, query, priority, assignee, tag, focus, prefs.view, actorId],
  );
  const columns = useMemo(
    () => columnsFor(visible, w.users, prefs.grouping, prefs.sorting),
    [visible, w.users, prefs.grouping, prefs.sorting],
  );
  const selected = w.tickets.find((t) => t.id === detail);
  const unread = w.activity.filter((a) => a.at > seen).length;
  const activeFilters = [
    priority !== "",
    Boolean(assignee),
    Boolean(tag),
  ].filter(Boolean).length;
  const view = (name) => {
    preference({ view: name });
    setMobileNav(false);
    setMenu("");
    setCommand(false);
  };
  const update = (id, patch, message) => {
    w.update(id, patch, message);
    notify(message || "Task updated");
  };
  const select = (id) => {
    if (w.tickets.some((t) => t.id === id)) {
      setDetail(id);
      setCommand(false);
    } else notify("This task is no longer on the board.");
  };
  const move = (id, patch, overId, cols) => {
    const source = w.tickets.find((t) => t.id === id);
    if (!source) return;
    const destination = cols.find(
      (c) =>
        `column:${c.id}` === overId || c.tickets.some((t) => t.id === overId),
    );
    const original = destination?.tickets || [];
    const originIndex = original.findIndex((t) => t.id === id);
    const targetIndex = original.findIndex((t) => t.id === overId);
    const ordered = original.filter((t) => t.id !== id);
    const at =
      originIndex >= 0 && targetIndex >= 0
        ? targetIndex
        : ordered.findIndex((t) => t.id === overId);
    ordered.splice(at < 0 ? ordered.length : at, 0, source);
    ordered.forEach((t, index) =>
      w.update(
        t.id,
        { ...(t.id === id ? patch : {}), rank: index },
        t.id === id ? "Moved task" : "Updated task order",
      ),
    );
    preference({ sorting: "manual" });
    notify("Task moved · custom order saved");
  };
  const showAssistant = (task = null, action = "summary") => {
    setDetail(null);
    setResult(null);
    setPrompt("");
    setAssistant({ task, action });
  };
  const runAssistant = async (action = assistant?.action) => {
    setBusy(true);
    try {
      const answer = await assist({
        action,
        tickets: w.tickets,
        task: assistant?.task,
        prompt,
      });
      setResult({ ...answer, action });
    } catch {
      notify("Assistant unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  };
  const commands = [
    ...NAV.map(([name, Icon]) => ({
      name: `Go to ${name}`,
      Icon,
      run: () => view(name),
    })),
    {
      name: "Create task",
      Icon: Plus,
      run: () => {
        setCreating({});
        setCommand(false);
      },
    },
    {
      name: "Toggle focus mode",
      Icon: Crosshair,
      run: () => {
        setFocus(!focus);
        setCommand(false);
      },
    },
    {
      name: "Switch theme",
      Icon: Moon,
      run: () => {
        preference({ theme: prefs.theme === "dark" ? "light" : "dark" });
        setCommand(false);
      },
    },
    ...w.tickets.map((t) => ({
      name: `${t.id} ${t.title}`,
      Icon: CheckSquare,
      run: () => select(t.id),
    })),
  ].filter((c) => c.name.toLowerCase().includes(commandQuery.toLowerCase()));
  return (
    <>
      <div
        className={`workspace-shell ${prefs.collapsed ? "sidebar-collapsed" : ""} ${focus ? "focus-mode" : ""} ${mobileNav ? "mobile-nav-open" : ""}`}
      >
        {mobileNav && (
          <button
            className="nav-scrim"
            aria-label="Close navigation"
            onClick={() => setMobileNav(false)}
          />
        )}
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-symbol" aria-hidden="true">
              <i />
              <i />
            </div>
            <span>
              Tandem<span className="brand-dot">.</span>
            </span>
            <button
              className="icon-button sidebar-toggle"
              onClick={() => preference({ collapsed: !prefs.collapsed })}
              aria-label={
                prefs.collapsed ? "Expand sidebar" : "Collapse sidebar"
              }
            >
              {prefs.collapsed ? (
                <PanelLeftOpen size={16} />
              ) : (
                <PanelLeftClose size={16} />
              )}
            </button>
          </div>
          <button
            className="workspace-switch"
            onClick={() => setMenu(menu === "workspace" ? "" : "workspace")}
            aria-expanded={menu === "workspace"}
          >
            <span className="workspace-monogram">P</span>
            <span className="workspace-copy">
              <strong>{prefs.name}</strong>
              <small>Local workspace</small>
            </span>
            <ChevronDown size={14} />
          </button>
          {menu === "workspace" && (
            <div className="sidebar-popover">
              <strong>Workspace settings</strong>
              <label>
                Workspace name
                <input
                  maxLength={40}
                  value={prefs.name}
                  onChange={(e) => preference({ name: e.target.value })}
                />
              </label>
              <p>
                One workspace, stored on this device. No account or cloud sync.
              </p>
              <button className="text-button" onClick={() => setMenu("")}>
                Done
              </button>
            </div>
          )}
          <button
            className="sidebar-search"
            onClick={() => {
              setCommand(true);
              setCommandQuery("");
            }}
          >
            <Search size={16} />
            <span>Search anything</span>
            <kbd>⌘ K</kbd>
          </button>
          <span className="nav-label">Workspace</span>
          <nav aria-label="Workspace navigation">
            {NAV.map(([name, Icon]) => (
              <button
                key={name}
                aria-label={name}
                className={`nav-item ${prefs.view === name ? "active" : ""}`}
                aria-current={prefs.view === name ? "page" : undefined}
                onClick={() => view(name)}
              >
                <Icon size={17} />
                <span>{name}</span>
                {name === "My tasks" && (
                  <small>
                    {
                      w.tickets.filter(
                        (t) =>
                          t.userId === actorId &&
                          !["Done", "Canceled"].includes(t.status),
                      ).length
                    }
                  </small>
                )}
                {prefs.view === name && name !== "My tasks" && <i />}
              </button>
            ))}
          </nav>
          <div className="sidebar-project">
            <span className="nav-label">Project</span>
            <button className="nav-item" onClick={() => view("Board")}>
              <span className="project-dot" />
              <span>Product development</span>
            </button>
            <button
              className="nav-item muted-nav"
              onClick={() => setCreating({})}
            >
              <Plus size={16} />
              <span>New task</span>
            </button>
          </div>
          <div className="sidebar-bottom">
            <button className="assistant-nav" onClick={() => showAssistant()}>
              <Sparkles size={17} />
              <span>
                Workspace assistant<small>Rule-based demo</small>
              </span>
              <ArrowUpRight size={14} />
            </button>
            <button className="nav-item" onClick={() => setHelp(true)}>
              <CircleHelp size={17} />
              <span>Help & shortcuts</span>
            </button>
            <button
              className="profile-button"
              onClick={() => setMenu(menu === "profile" ? "" : "profile")}
              aria-expanded={menu === "profile"}
            >
              <Avatar user={actor} />
              <span>
                <strong>{actor?.name || "Your workspace"}</strong>
                <small>Viewing task ownership</small>
              </span>
              <ChevronDown size={14} />
            </button>
            {menu === "profile" && (
              <div className="profile-menu">
                <label>
                  View tasks as
                  <select
                    aria-label="View tasks as"
                    value={actorId}
                    onChange={(e) => preference({ actor: e.target.value })}
                  >
                    {w.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  This changes My tasks and Focus mode. It is not a signed-in
                  identity.
                </p>
                <button className="text-button" onClick={() => setMenu("")}>
                  Done
                </button>
              </div>
            )}
          </div>
        </aside>
        <main className="workspace-main">
          <header className="topbar">
            <div className="breadcrumbs">
              <button
                className="icon-button mobile-menu"
                onClick={() => setMobileNav(!mobileNav)}
                aria-label="Open navigation"
              >
                <Menu size={18} />
              </button>
              {focus && (
                <button className="text-button" onClick={() => setFocus(false)}>
                  <ArrowLeft size={15} /> Exit focus
                </button>
              )}
              <span className="breadcrumb-workspace">Workspace</span>
              <ChevronRight size={13} />
              <span>Product development</span>
              <ChevronRight size={13} />
              <strong>{prefs.view}</strong>
            </div>
            <div className="topbar-actions">
              <span className="local-indicator">
                <span />
                {w.storageError
                  ? "Session only"
                  : w.loading
                    ? "Loading workspace"
                    : w.loaded
                      ? "Saved on this device"
                      : "Local workspace"}
              </span>
              <button
                className="icon-button"
                onClick={() =>
                  preference({
                    theme: prefs.theme === "dark" ? "light" : "dark",
                  })
                }
                aria-label={`Switch to ${prefs.theme === "dark" ? "light" : "dark"} theme`}
              >
                {prefs.theme === "dark" ? (
                  <Sun size={17} />
                ) : (
                  <Moon size={17} />
                )}
              </button>
              <button
                className="icon-button notification-button"
                onClick={() =>
                  setMenu(menu === "notifications" ? "" : "notifications")
                }
                aria-label={`Notifications, ${unread} unread`}
                aria-expanded={menu === "notifications"}
              >
                <Bell size={17} />
                {unread > 0 && <i />}
              </button>
              <div className="team-avatars" aria-label="Team members">
                {w.users.slice(0, 4).map((u) => (
                  <Avatar key={u.id} user={u} small />
                ))}
                {w.users.length > 4 && (
                  <span className="avatar small extra">
                    +{w.users.length - 4}
                  </span>
                )}
              </div>
            </div>
          </header>
          {menu === "notifications" && (
            <section className="notification-panel" aria-label="Notifications">
              <div className="section-heading">
                <h2>Activity inbox</h2>
                <button
                  className="icon-button"
                  aria-label="Close notifications"
                  onClick={() => setMenu("")}
                >
                  <X size={15} />
                </button>
              </div>
              <button
                className="text-button"
                disabled={!unread}
                onClick={() => {
                  const time = new Date().toISOString();
                  setSeen(time);
                  try {
                    localStorage.setItem(
                      "tandem.seen.v1",
                      JSON.stringify(time),
                    );
                  } catch {
                    notify("Read state could not be saved.");
                  }
                }}
              >
                Mark all read
              </button>
              {!w.activity.length && (
                <p className="muted">Your task changes will appear here.</p>
              )}
              {w.activity.slice(0, 12).map((a) => (
                <button
                  className="notification-item"
                  key={a.id}
                  onClick={() => {
                    select(a.taskId);
                    setMenu("");
                  }}
                >
                  <strong>
                    {a.taskId} · {a.message}
                  </strong>
                  <span>{a.title}</span>
                  <time>{new Date(a.at).toLocaleString()}</time>
                </button>
              ))}
            </section>
          )}
          <section className="page-heading">
            <div className="project-heading-icon">
              <FolderKanban size={24} />
            </div>
            <div>
              <h1>
                {prefs.view === "Board" ? "Product development" : prefs.view}
              </h1>
              <p>
                {prefs.view === "Board"
                  ? "Less noise. More momentum. One shared view of the work."
                  : prefs.view === "My tasks"
                    ? `A little space to focus on ${actor?.name || "your"}’s work.`
                    : prefs.view === "Analytics"
                      ? "See where work flows, and where it needs a little help."
                      : prefs.view === "Timeline"
                        ? "A clear view of the dates that matter."
                        : "The work, the people, and the next step."}
              </p>
            </div>
            <div className="heading-actions">
              <button
                className={`secondary-button focus-toggle ${focus ? "selected" : ""}`}
                onClick={() => setFocus(!focus)}
                aria-pressed={focus}
              >
                <Crosshair size={15} />
                {focus ? "Exit focus" : "Focus"}
              </button>
              <button
                className="primary-button"
                onClick={() =>
                  setCreating({
                    userId: prefs.view === "My tasks" ? actorId : "",
                  })
                }
              >
                <Plus size={16} /> New task
              </button>
            </div>
          </section>
          <div
            className="view-tabs"
            role="navigation"
            aria-label="Project views"
          >
            {[
              ["Board", Columns3],
              ["My tasks", CheckSquare],
              ["Timeline", CalendarDays],
              ["Analytics", BarChart3],
            ].map(([name, Icon]) => (
              <button
                key={name}
                className={prefs.view === name ? "selected" : ""}
                onClick={() => view(name)}
              >
                <Icon size={15} />
                {name === "My tasks" ? "List" : name}
              </button>
            ))}
            <button
              className="assistant-trigger"
              onClick={() => showAssistant()}
            >
              <Sparkles size={15} /> Assistant <span>DEMO</span>
            </button>
          </div>
          {(w.storageError || prefError) && (
            <div className="error-banner" role="alert">
              {w.storageError || prefError}
            </div>
          )}
          {w.error && (
            <div className="error-banner" role="alert">
              <WifiOff size={16} />
              {w.error} {w.loaded && "Showing saved data."}
              <button onClick={w.retry} className="text-button">
                <RotateCcw size={14} /> Retry
              </button>
            </div>
          )}
          {["Board", "My tasks"].includes(prefs.view) && (
            <>
              <div className="board-toolbar">
                <div className="toolbar-controls">
                  <label className="select-control">
                    <Columns3 size={14} />
                    <span>Group</span>
                    <select
                      aria-label="Grouping"
                      value={prefs.grouping}
                      onChange={(e) =>
                        preference({ grouping: e.target.value, columns: [] })
                      }
                    >
                      <option value="status">Status</option>
                      <option value="user">Assignee</option>
                      <option value="priority">Priority</option>
                    </select>
                  </label>
                  <label className="select-control">
                    <ArrowDownWideNarrow size={14} />
                    <select
                      aria-label="Ordering"
                      value={prefs.sorting}
                      onChange={(e) => preference({ sorting: e.target.value })}
                    >
                      <option value="priority">Priority</option>
                      <option value="title">Title</option>
                      <option value="manual">Custom order</option>
                    </select>
                  </label>
                  <button
                    className={`filter-button ${activeFilters ? "selected" : ""}`}
                    onClick={() => setFilters(!filters)}
                    aria-expanded={filters}
                  >
                    <SlidersHorizontal size={14} /> Filters
                    {activeFilters > 0 && <b>{activeFilters}</b>}
                  </button>
                </div>
                <div className="toolbar-search">
                  <Search size={14} />
                  <input
                    ref={inputRef}
                    aria-label="Search tasks"
                    placeholder="Search tasks…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query && (
                    <button
                      className="icon-button"
                      aria-label="Clear search"
                      onClick={() => setQuery("")}
                    >
                      <X size={13} />
                    </button>
                  )}
                  <span>{visible.length} tasks</span>
                </div>
              </div>
              {filters && (
                <div className="filter-panel">
                  <label>
                    Priority
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      <option value="">All priorities</option>
                      {PRIORITIES.map((p, i) => (
                        <option value={i} key={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Assignee
                    <select
                      value={assignee}
                      onChange={(e) => setAssignee(e.target.value)}
                    >
                      <option value="">Everyone</option>
                      {w.users.map((u) => (
                        <option value={u.id} key={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Tag
                    <select
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                    >
                      <option value="">All tags</option>
                      {[
                        ...new Set(
                          w.tickets
                            .flatMap((t) => t.tag || [])
                            .map((t) => t.toLowerCase()),
                        ),
                      ].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="text-button"
                    onClick={() => {
                      setPriority("");
                      setAssignee("");
                      setTag("");
                      setQuery("");
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
              <Pulse tickets={focus ? visible : w.tickets} />
            </>
          )}
          {w.loading && !w.loaded ? (
            <div
              className="skeleton-board"
              role="status"
              aria-label="Loading tickets"
            >
              {[1, 2, 3, 4].map((i) => (
                <div key={i}>
                  <span />
                  <i />
                  <i />
                  <i />
                </div>
              ))}
            </div>
          ) : !w.error || w.loaded ? (
            <>
              {prefs.view === "Board" && (
                <Board
                  columns={columns}
                  grouping={prefs.grouping}
                  users={w.users}
                  onSelect={select}
                  onUpdate={update}
                  onCreate={setCreating}
                  onMove={move}
                  spotlight={detail}
                  collapsed={prefs.columns}
                  onCollapse={(id) =>
                    preference({
                      columns: prefs.columns.includes(id)
                        ? prefs.columns.filter((c) => c !== id)
                        : [...prefs.columns, id],
                    })
                  }
                />
              )}{" "}
              {prefs.view === "My tasks" && (
                <div className="list-page">
                  <TaskList
                    tickets={visible}
                    users={w.users}
                    onSelect={select}
                    empty="No tasks assigned to this person match your filters."
                  />
                </div>
              )}
              {prefs.view === "Overview" && (
                <Overview
                  tickets={focus ? visible : w.tickets}
                  users={w.users}
                  activity={w.activity}
                  onSelect={select}
                  onView={view}
                />
              )}{" "}
              {prefs.view === "Timeline" && (
                <Timeline
                  tickets={focus ? visible : w.tickets}
                  users={w.users}
                  onSelect={select}
                />
              )}{" "}
              {prefs.view === "Analytics" && (
                <Analytics
                  tickets={focus ? visible : w.tickets}
                  users={w.users}
                  activity={w.activity}
                  onSelect={select}
                />
              )}
            </>
          ) : (
            <div className="empty-state large">
              <WifiOff size={30} />
              <h2>Let’s reconnect.</h2>
              <p>
                The board couldn’t load. Retry when your connection is ready.
              </p>
              <button className="primary-button" onClick={w.retry}>
                Retry loading
              </button>
            </div>
          )}
          <footer className="workspace-footer">
            <span>
              <span className="tiny-brand" /> Tandem · space to move work
              forward
            </span>
            <button className="text-button" onClick={() => setHelp(true)}>
              Local workspace <CircleHelp size={12} />
            </button>
          </footer>
        </main>
      </div>
      {creating !== null && (
        <TaskCreate
          initial={creating}
          users={w.users}
          onClose={() => setCreating(null)}
          onCreate={(draft) => {
            w.create(draft);
            notify("Task created");
          }}
        />
      )}
      {selected && (
        <TaskDetail
          key={selected.id}
          task={selected}
          users={w.users}
          activity={w.activity}
          actor={actor}
          onClose={() => setDetail(null)}
          onUpdate={update}
          onDelete={(id) => {
            w.remove(id);
            notify("Task deleted");
          }}
          onAssist={showAssistant}
        />
      )}
      {command && (
        <Surface
          title="Search your workspace"
          onClose={() => setCommand(false)}
        >
          <div className="command-search">
            <Search size={18} />
            <input
              aria-label="Command search"
              placeholder="Search tasks or jump to a view…"
              value={commandQuery}
              onChange={(e) => setCommandQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && commands[0]) commands[0].run();
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  document.querySelector(".command-results button")?.focus();
                }
              }}
            />
            <kbd>ESC</kbd>
          </div>
          <div
            className="command-results"
            onKeyDown={(e) => {
              if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
              e.preventDefault();
              const buttons = [...e.currentTarget.querySelectorAll("button")];
              const index = buttons.indexOf(document.activeElement);
              buttons[
                (index + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) %
                  buttons.length
              ]?.focus();
            }}
          >
            {commands.slice(0, 20).map((c, i) => (
              <button key={`${c.name}-${i}`} onClick={c.run}>
                <c.Icon size={16} />
                <span>{c.name}</span>
                <ChevronRight size={13} />
              </button>
            ))}
            {!commands.length && (
              <p className="muted">No matching tasks or commands.</p>
            )}
          </div>
          <div className="command-footer">
            <Command size={13} /> Search · ↑↓ Navigate · Enter to open
          </div>
        </Surface>
      )}
      {assistant && (
        <Surface
          title="Workspace assistant"
          onClose={() => {
            setAssistant(null);
            setResult(null);
          }}
          panel
        >
          <div className="assistant-content">
            <div className="demo-notice">
              <Sparkles size={19} />
              <div>
                <strong>Demo mode · no AI connected</strong>
                <p>
                  Deterministic rules using your board data. No model calls, no
                  generated intelligence, and no data sent to an AI provider.
                </p>
              </div>
            </div>
            <h3>A clearer next step.</h3>
            <p className="muted">
              Choose a starting point. Review every suggestion before applying
              it.
            </p>
            <label>
              Action
              <select
                value={assistant.action}
                onChange={(e) => {
                  setAssistant({ ...assistant, action: e.target.value });
                  setResult(null);
                }}
              >
                <option value="summary">Summarize project progress</option>
                <option value="blockers">Identify recorded blockers</option>
                <option value="create">Text to task</option>
                <option value="subtasks" disabled={!assistant.task}>
                  Suggest a task checklist
                </option>
                <option value="priority" disabled={!assistant.task}>
                  Suggest task priority
                </option>
              </select>
            </label>
            {!assistant.task && (
              <label>
                Optional task context
                <select
                  value=""
                  onChange={(e) => {
                    const task = w.tickets.find((t) => t.id === e.target.value);
                    if (task)
                      setAssistant({ ...assistant, task, action: "subtasks" });
                  }}
                >
                  <option value="">Choose a task…</option>
                  {w.tickets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id} · {t.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {assistant.task && (
              <div className="assistant-task">
                {assistant.task.id} · {assistant.task.title}
              </div>
            )}
            {assistant.action === "create" && (
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Add a task to review the onboarding flow"
                aria-label="Task instruction"
                rows={4}
              />
            )}
            <button
              className="primary-button"
              disabled={
                busy || (assistant.action === "create" && !prompt.trim())
              }
              onClick={() => runAssistant()}
            >
              <Sparkles size={15} />
              {busy ? "Preparing…" : "Run demo assistant"}
            </button>
            {result && (
              <div className="assistant-result" aria-live="polite">
                <span className="tag">Rule-based result</span>
                <p>{result.text}</p>
                {result.subtasks && (
                  <>
                    <ul>
                      {result.subtasks.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <button
                      className="secondary-button"
                      onClick={() => {
                        const t = w.tickets.find(
                          (t) => t.id === assistant.task?.id,
                        );
                        if (t) {
                          update(
                            t.id,
                            {
                              subtasks: [
                                ...(t.subtasks || []),
                                ...result.subtasks.map((title) => ({
                                  title,
                                  done: false,
                                })),
                              ],
                            },
                            "Added demo checklist",
                          );
                          setResult(null);
                        }
                      }}
                    >
                      Add checklist to task
                    </button>
                  </>
                )}
                {result.priority !== undefined && (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      update(
                        assistant.task.id,
                        { priority: result.priority },
                        "Applied suggested priority",
                      );
                      setResult(null);
                    }}
                  >
                    Apply priority
                  </button>
                )}
                {result.draft && (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setCreating(result.draft);
                      setAssistant(null);
                    }}
                  >
                    Review task draft
                  </button>
                )}
              </div>
            )}
            <p className="assistant-footnote">
              An adapter in workspace/Assistant.js provides the integration
              point for a future server-side LLM service.
            </p>
          </div>
        </Surface>
      )}
      {help && (
        <Surface
          title="A workspace that stays yours"
          onClose={() => setHelp(false)}
        >
          <div className="help-content">
            <p>
              Tandem reads tickets from the QuickSell assignment API. Edits, new
              tasks, comments, and activity are saved in this browser only. They
              are not synced to the server or other devices.
            </p>
            <p>
              <strong>Search:</strong> Ctrl / Cmd + K. Use Tab to move through
              controls and Escape to close dialogs.
            </p>
            <p>
              <strong>Move tasks:</strong> drag the grip on a card, or open a
              task and change Status, Priority, or Assignee. Keyboard users can
              focus a grip, press Space, use arrow keys, and press Space to
              drop; Escape cancels.
            </p>
            <p>
              <strong>Custom order:</strong> dragging switches the board to
              custom order. Priority and title sorting remain available.
            </p>
            <p>
              <strong>AI:</strong> the assistant is a rule-based demo,
              explicitly labelled. No AI provider is configured.
            </p>
            <p>
              Local storage is not a secure shared backend. Clearing browser
              data removes local changes. Keep important work backed up
              elsewhere.
            </p>
          </div>
        </Surface>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          {toast}
          <button
            className="icon-button"
            onClick={() => setToast("")}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
