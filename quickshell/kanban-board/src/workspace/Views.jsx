import React, { useState, useEffect } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  CalendarDays,
  Ban,
  Play,
  Pause,
  Inbox,
} from "lucide-react";
import { Avatar, StatusIcon, PriorityIcon, Progress } from "./UI";
import { summarize, STATUSES, isOverdue } from "./model";
export function TaskList({
  tickets,
  users,
  onSelect,
  empty = "No tasks match this view.",
}) {
  return (
    <div className="task-list">
      {!tickets.length && (
        <div className="empty-state">
          <Inbox size={28} />
          <h3>All clear here</h3>
          <p>{empty}</p>
        </div>
      )}
      {tickets.map((t) => (
        <button className="task-row" key={t.id} onClick={() => onSelect(t.id)}>
          <StatusIcon status={t.status} />
          <span className="task-id">{t.id}</span>
          <strong>{t.title}</strong>
          <PriorityIcon priority={t.priority} />
          <Avatar user={users.find((u) => u.id === t.userId)} small />
          <ArrowUpRight size={14} />
        </button>
      ))}
    </div>
  );
}
export function Pulse({ tickets }) {
  const s = summarize(tickets);
  return (
    <div className="pulse-strip">
      <div className="pulse-main">
        <span className="pulse-dot" />
        <span>Project pulse</span>
        <strong>{s.percent}% complete</strong>
        <Progress value={s.percent} label="Project completion" />
      </div>
      <span>
        <CircleDot size={14} />
        <b>{s.active}</b> in progress
      </span>
      <span className={s.overdue ? "overdue" : ""}>
        <CalendarDays size={14} />
        <b>{s.overdue}</b> overdue
      </span>
      <span>
        <Ban size={14} />
        <b>{s.blocked}</b> blocked
      </span>
    </div>
  );
}
export function Workload({ tickets, users }) {
  const rows = [...users, { id: "", name: "Unassigned" }].map((u) => ({
    ...u,
    count: tickets.filter(
      (t) =>
        (t.userId || "") === u.id && !["Done", "Canceled"].includes(t.status),
    ).length,
  }));
  const max = Math.max(1, ...rows.map((u) => u.count));
  return (
    <section className="report-section">
      <h2>Workload distribution</h2>
      <p className="muted">
        Unfinished tasks by assignee. Intensity is relative to this board.
      </p>
      <div className="workload">
        {rows.map((u) => (
          <div className="workload-row" key={u.id}>
            <Avatar user={u} small />
            <span>{u.name}</span>
            <div className="heatmap" aria-label={`${u.count} unfinished tasks`}>
              {Array.from({ length: 10 }, (_, i) => (
                <i
                  key={i}
                  className={
                    i < Math.ceil((u.count / max) * 10) ? "filled" : ""
                  }
                />
              ))}
            </div>
            <b>{u.count}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
export function ActivityReplay({ activity, onSelect }) {
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const events = [...activity].reverse();
  useEffect(() => {
    if (!playing || !events.length) return;
    const id = setInterval(
      () =>
        setIndex((i) => {
          if (i >= events.length - 1) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        }),
      1200,
    );
    return () => clearInterval(id);
  }, [playing, events.length]);
  return (
    <section className="report-section">
      <div className="section-heading">
        <h2>Activity replay</h2>
        <button
          className="secondary-button"
          disabled={!events.length}
          onClick={() => {
            if (index === events.length - 1) setIndex(0);
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}{" "}
          {playing ? "Pause" : "Replay"}
        </button>
      </div>
      <p className="muted">
        Real changes recorded in this browser. Original API history is not
        available.
      </p>
      {!events.length ? (
        <div className="quiet-empty">
          Move or edit a task to start your activity history.
        </div>
      ) : (
        <>
          <input
            className="replay-slider"
            type="range"
            aria-label="Activity replay position"
            min="0"
            max={events.length - 1}
            value={index}
            onChange={(e) => {
              setPlaying(false);
              setIndex(Number(e.target.value));
            }}
          />
          <div className="replay-event">
            <time>{new Date(events[index]?.at).toLocaleString()}</time>
            <button
              className="text-button"
              onClick={() => onSelect(events[index]?.taskId)}
            >
              {events[index]?.taskId} · {events[index]?.title}
            </button>
            <p>{events[index]?.message}</p>
          </div>
        </>
      )}
    </section>
  );
}
export function Overview({ tickets, users, activity, onSelect, onView }) {
  const s = summarize(tickets);
  const next = [...tickets]
    .filter((t) => !["Done", "Canceled"].includes(t.status))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 4);
  return (
    <div className="report-page">
      <div className="overview-intro">
        <div>
          <h2>
            A little clarity.
            <br />A lot of forward motion.
          </h2>
          <p>Your workspace, at a glance. Pick up where the team left off.</p>
        </div>
        <div className="completion-disc">
          <CheckCircle2 size={26} />
          <strong>
            {s.done}
            <small> / {s.total}</small>
          </strong>
          <span>tasks complete</span>
        </div>
      </div>
      <Pulse tickets={tickets} />
      <div className="report-grid">
        <section className="report-section">
          <div className="section-heading">
            <h2>Next up</h2>
            <button className="text-button" onClick={() => onView("Board")}>
              Open board <ArrowUpRight size={14} />
            </button>
          </div>
          <TaskList tickets={next} users={users} onSelect={onSelect} />
        </section>
        <Workload tickets={tickets} users={users} />
      </div>
      <ActivityReplay activity={activity} onSelect={onSelect} />
    </div>
  );
}
export function Timeline({ tickets, users, onSelect }) {
  const dated = tickets
    .filter((t) => t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const dates = [...new Set(dated.map((t) => t.dueDate))];
  return (
    <div className="report-page">
      <div className="view-explainer">
        <CalendarDays size={21} />
        <div>
          <h2>Make room for what’s next.</h2>
          <p>Tasks appear here when you add a due date in task details.</p>
        </div>
      </div>
      {!dates.length ? (
        <div className="empty-state large">
          <CalendarDays size={32} />
          <h3>A clear calendar</h3>
          <p>
            No due dates yet. Open a task and choose a date to build your
            timeline.
          </p>
        </div>
      ) : (
        dates.map((date) => (
          <section className="timeline-group" key={date}>
            <h3>
              {new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </h3>
            <TaskList
              tickets={dated.filter((t) => t.dueDate === date)}
              users={users}
              onSelect={onSelect}
            />
          </section>
        ))
      )}
      {dated.some((t) => isOverdue(t)) && (
        <p className="muted">Overdue dates refer to unfinished tasks only.</p>
      )}
    </div>
  );
}
export function Analytics({ tickets, users, activity, onSelect }) {
  const s = summarize(tickets);
  const completions = activity.filter(
    (a) => a.to === "Done" && a.from !== "Done",
  );
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return {
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      key: date.toLocaleDateString(),
    };
  });
  const counts = days.map((d) => ({
    ...d,
    count: completions.filter(
      (a) => new Date(a.at).toLocaleDateString() === d.key,
    ).length,
  }));
  const max = Math.max(1, ...counts.map((d) => d.count));
  return (
    <div className="report-page">
      <Pulse tickets={tickets} />
      <div className="report-grid">
        <section className="report-section">
          <h2>Status distribution</h2>
          <p className="muted">
            Every task accounted for, across the workspace.
          </p>
          {[...new Set([...STATUSES, ...tickets.map((t) => t.status)])].map(
            (status) => {
              const n = tickets.filter((t) => t.status === status).length;
              return (
                <div className="status-report" key={status}>
                  <StatusIcon status={status} />
                  <span>{status}</span>
                  <Progress
                    value={s.total ? (n / s.total) * 100 : 0}
                    label={`${status} share`}
                  />
                  <b>{n}</b>
                </div>
              );
            },
          )}
        </section>
        <Workload tickets={tickets} users={users} />
        <section className="report-section">
          <h2>Completion trend</h2>
          <p className="muted">
            Task completions recorded locally over the last seven days.
            Re-completing a reopened task counts as another completion event.
          </p>
          <div className="bar-chart">
            {counts.map((d) => (
              <div key={d.key}>
                <b>{d.count}</b>
                <span style={{ height: `${(d.count / max) * 120 + 2}px` }} />
                <small>{d.label}</small>
              </div>
            ))}
          </div>
          {!completions.length && (
            <p className="muted">No recorded completions yet.</p>
          )}
        </section>
        <ActivityReplay activity={activity} onSelect={onSelect} />
      </div>
    </div>
  );
}
