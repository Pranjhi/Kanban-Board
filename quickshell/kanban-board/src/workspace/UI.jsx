import React, { useEffect, useRef } from "react";
import {
  Circle,
  CircleDashed,
  CircleDot,
  CheckCircle2,
  XCircle,
  Signal,
  AlertCircle,
  Minus,
  X,
} from "lucide-react";
const colors = ["#b2c2d7", "#d6bdad", "#bdc6aa", "#c4b8da", "#a7c7c9"];
export function Avatar({ user, small = false }) {
  const name = user?.name || "Unassigned";
  const index =
    name.split("").reduce((n, c) => n + c.charCodeAt(0), 0) % colors.length;
  return (
    <span
      className={`avatar ${small ? "small" : ""}`}
      style={{ background: colors[index] }}
      title={name}
      aria-label={name}
    >
      {name
        .split(" ")
        .slice(0, 2)
        .map((s) => s[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
export function StatusIcon({ status }) {
  const Component =
    {
      Backlog: CircleDashed,
      Todo: Circle,
      "In progress": CircleDot,
      Done: CheckCircle2,
      Canceled: XCircle,
    }[status] || Circle;
  return (
    <Component
      size={15}
      className={`status-icon status-${status?.replaceAll(" ", "-").toLowerCase()}`}
      aria-label={`Status: ${status}`}
    />
  );
}
export function PriorityIcon({ priority = 0 }) {
  const Component =
    priority === 4 ? AlertCircle : priority === 0 ? Minus : Signal;
  return (
    <Component
      size={14}
      className={priority === 4 ? "urgent" : ""}
      aria-label={`Priority ${priority}`}
    />
  );
}
export function Progress({ value, label }) {
  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${value}%` }} />
    </div>
  );
}
export function Surface({ title, onClose, children, panel = false }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const node = ref.current;
    const focusable = () => [
      ...node.querySelectorAll(
        'button:not(:disabled),input,select,textarea,a[href],[tabindex="0"]',
      ),
    ];
    focusable()[0]?.focus();
    const shell = document.querySelector(".workspace-shell");
    if (shell) shell.setAttribute("inert", "");
    const key = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      }
      if (e.key === "Tab") {
        const items = focusable();
        if (!items.length) {
          e.preventDefault();
          return;
        }
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items[items.length - 1].focus();
        } else if (
          !e.shiftKey &&
          document.activeElement === items[items.length - 1]
        ) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    node.addEventListener("keydown", key);
    return () => {
      node.removeEventListener("keydown", key);
      shell?.removeAttribute("inert");
      previous?.focus?.();
    };
  }, []);
  return (
    <div
      data-testid="dialog-backdrop"
      className={`modal-backdrop ${panel ? "panel-backdrop" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={ref}
        className={panel ? "detail-panel" : "modal"}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="dialog-heading">
          <h2>{title}</h2>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
