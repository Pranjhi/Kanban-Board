import React, { useState } from "react";
import { Plus, MessageSquare, Clock3, Trash2 } from "lucide-react";
import { Surface, Avatar } from "./UI";
import { STATUSES, PRIORITIES } from "./model";
export function TaskCreate({ initial, users, onClose, onCreate }) {
  const [draft, setDraft] = useState({
    title: "",
    description: "",
    status: "Todo",
    priority: 0,
    userId: "",
    tag: [],
    ...initial,
  });
  return (
    <Surface title="Create a task" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.title.trim()) {
            onCreate({ ...draft, title: draft.title.trim() });
            onClose();
          }
        }}
        className="task-form"
      >
        <label>
          Task title
          <input
            autoComplete="off"
            required
            maxLength={240}
            placeholder="What needs to happen?"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </label>
        <label>
          Description
          <textarea
            rows={4}
            placeholder="Add context, requirements, or a definition of done…"
            value={draft.description}
            onChange={(e) =>
              setDraft({ ...draft, description: e.target.value })
            }
          />
        </label>
        <div className="form-grid">
          <label>
            Status
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
            >
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select
              value={draft.priority}
              onChange={(e) =>
                setDraft({ ...draft, priority: Number(e.target.value) })
              }
            >
              {PRIORITIES.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Assignee
            <select
              value={draft.userId}
              onChange={(e) => setDraft({ ...draft, userId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input
              type="date"
              value={draft.dueDate || ""}
              onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
            />
          </label>
        </div>
        <div className="dialog-footer">
          <span>Saved in this browser</span>
          <button className="primary-button" type="submit">
            <Plus size={16} /> Create task
          </button>
        </div>
      </form>
    </Surface>
  );
}
export default function TaskDetail({
  task,
  users,
  activity,
  onClose,
  onUpdate,
  onDelete,
  actor,
  onAssist,
}) {
  const [draft, setDraft] = useState({
    title: task.title,
    description: task.description || "",
    tags: (task.tag || []).join(", "),
  });
  const flush = () =>
    onUpdate(
      task.id,
      {
        title: draft.title.trim() || task.title,
        description: draft.description,
        tag: [
          ...new Set(
            draft.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean),
          ),
        ],
      },
      "Edited task details",
    );
  const finish = () => {
    flush();
    onClose();
  };
  const [subtask, setSubtask] = useState("");
  const [comment, setComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const patch = (p, m) => onUpdate(task.id, p, m);
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const comments = Array.isArray(task.comments) ? task.comments : [];
  return (
    <Surface title={task.id} onClose={finish} panel>
      <div className="detail-body">
        <input
          className="title-input"
          aria-label="Task title"
          key={task.id}
          value={draft.title}
          maxLength={240}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          onBlur={flush}
        />
        <div className="property-grid">
          <label>
            Status
            <select
              value={task.status}
              onChange={(e) =>
                patch({ status: e.target.value }, `Moved to ${e.target.value}`)
              }
            >
              {[...new Set([...STATUSES, task.status])].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select
              value={task.priority}
              onChange={(e) =>
                patch({ priority: Number(e.target.value) }, "Changed priority")
              }
            >
              {PRIORITIES.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Assignee
            <select
              value={task.userId || ""}
              onChange={(e) =>
                patch({ userId: e.target.value }, "Changed assignee")
              }
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input
              type="date"
              value={task.dueDate || ""}
              onChange={(e) =>
                patch({ dueDate: e.target.value }, "Changed due date")
              }
            />
          </label>
        </div>
        <label className="check-label">
          <input
            type="checkbox"
            checked={Boolean(task.blocked)}
            onChange={(e) =>
              patch(
                { blocked: e.target.checked },
                e.target.checked ? "Marked blocked" : "Unblocked task",
              )
            }
          />{" "}
          Mark as blocked
        </label>
        <label className="section-label">
          Description
          <textarea
            rows={5}
            key={`${task.id}-desc`}
            value={draft.description}
            onChange={(e) =>
              setDraft({ ...draft, description: e.target.value })
            }
            placeholder="Give this task a little context…"
            onBlur={flush}
          />
        </label>
        <label className="section-label">
          Tags
          <input
            value={draft.tags}
            onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
            key={`${task.id}-tags`}
            placeholder="Feature, Design, API"
            onBlur={flush}
          />
        </label>
        <div className="section-heading">
          <h3>
            Subtasks{" "}
            <span>
              {subtasks.filter((s) => s.done).length}/{subtasks.length}
            </span>
          </h3>
          <button
            className="text-button"
            onClick={() => {
              flush();
              onAssist(
                {
                  ...task,
                  title: draft.title.trim() || task.title,
                  description: draft.description,
                },
                "subtasks",
              );
            }}
          >
            Generate · demo
          </button>
        </div>
        {subtasks.map((s, i) => (
          <label className="subtask" key={`${s.title}-${i}`}>
            <input
              type="checkbox"
              checked={Boolean(s.done)}
              onChange={(e) =>
                patch(
                  {
                    subtasks: subtasks.map((a, j) =>
                      j === i ? { ...a, done: e.target.checked } : a,
                    ),
                  },
                  "Updated subtask",
                )
              }
            />
            <span className={s.done ? "completed" : ""}>{s.title}</span>
            <button
              className="icon-button"
              aria-label={`Remove subtask ${s.title}`}
              onClick={(e) => {
                e.preventDefault();
                patch(
                  { subtasks: subtasks.filter((_, j) => i !== j) },
                  "Removed subtask",
                );
              }}
            >
              <Trash2 size={13} />
            </button>
          </label>
        ))}
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (subtask.trim()) {
              patch(
                {
                  subtasks: [
                    ...subtasks,
                    { title: subtask.trim(), done: false },
                  ],
                },
                "Added subtask",
              );
              setSubtask("");
            }
          }}
        >
          <input
            aria-label="New subtask"
            value={subtask}
            onChange={(e) => setSubtask(e.target.value)}
            placeholder="Add a subtask…"
            maxLength={240}
          />
          <button
            className="icon-button"
            aria-label="Add subtask"
            disabled={!subtask.trim()}
          >
            <Plus size={16} />
          </button>
        </form>
        <h3 className="section-heading">
          <MessageSquare size={15} /> Comments <span>{comments.length}</span>
        </h3>
        {!comments.length && (
          <p className="muted">No comments yet. Start the conversation.</p>
        )}
        {comments.map((c, i) => (
          <div className="comment" key={i}>
            <Avatar user={{ name: c.author }} small />
            <div>
              <strong>{c.author}</strong>
              <time>{new Date(c.at).toLocaleString()}</time>
              <p>{c.text}</p>
            </div>
          </div>
        ))}
        <form
          className="comment-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (comment.trim()) {
              patch(
                {
                  comments: [
                    ...comments,
                    {
                      text: comment.trim(),
                      author: actor?.name || "Local user",
                      at: new Date().toISOString(),
                    },
                  ],
                },
                "Added a comment",
              );
              setComment("");
            }
          }}
        >
          <textarea
            aria-label="Comment"
            placeholder="Write a comment…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={4000}
          />
          <button className="secondary-button" disabled={!comment.trim()}>
            Post comment
          </button>
        </form>
        <h3 className="section-heading">
          <Clock3 size={15} /> Activity
        </h3>
        {activity
          .filter((a) => a.taskId === task.id)
          .slice(0, 12)
          .map((a) => (
            <div className="activity-item" key={a.id}>
              <span>{a.message}</span>
              <time>{new Date(a.at).toLocaleString()}</time>
            </div>
          ))}
        {!activity.some((a) => a.taskId === task.id) && (
          <p className="muted">
            Changes made in this browser will appear here.
          </p>
        )}
        <div className="danger-zone">
          {confirmDelete ? (
            <>
              <span>Delete this task from your local board?</span>
              <button
                className="danger-button"
                onClick={() => {
                  onDelete(task.id);
                  onClose();
                }}
              >
                Delete task
              </button>
              <button
                className="text-button"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              className="text-button danger"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={14} /> Delete task
            </button>
          )}
        </div>
      </div>
    </Surface>
  );
}
