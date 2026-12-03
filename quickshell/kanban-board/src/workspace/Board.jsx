import React, { useState, useRef } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  DragOverlay,
  closestCorners,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus,
  MoreHorizontal,
  ChevronsLeft,
  GripVertical,
  CalendarDays,
  CheckSquare,
  MessageSquare,
  Ban,
  Check,
} from "lucide-react";
import { Avatar, StatusIcon, PriorityIcon } from "./UI";
import { dropPatch, isOverdue } from "./model";
function Ticket({
  ticket,
  users,
  onSelect,
  onUpdate,
  spotlight,
  dragging = false,
}) {
  const [menu, setMenu] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: ticket.id, data: { ticket } });
  const user = users.find((u) => u.id === ticket.userId);
  const subs = ticket.subtasks || [];
  return (
    <article
      ref={setNodeRef}
      className={`task-card ${spotlight && spotlight !== ticket.id ? "dimmed" : ""} ${isDragging ? "dragging" : ""} ${dragging ? "drag-overlay" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <div className="card-meta">
        <span>{ticket.id}</span>
        <div className="card-actions">
          <button
            className="icon-button drag-handle"
            {...attributes}
            {...listeners}
            aria-label={`Move ${ticket.id}`}
          >
            <GripVertical size={14} />
          </button>
          <button
            className="icon-button"
            aria-label={`Actions for ${ticket.id}`}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <MoreHorizontal size={15} />
          </button>
        </div>
      </div>
      <button className="card-open" onClick={() => onSelect(ticket.id)}>
        <StatusIcon status={ticket.status} />
        <h3>{ticket.title}</h3>
      </button>
      <div className="card-tags">
        {(ticket.tag || []).slice(0, 2).map((t) => (
          <span className="tag" key={t}>
            <span />
            {t}
          </span>
        ))}
        {ticket.blocked && (
          <span className="blocked-tag">
            <Ban size={11} /> Blocked
          </span>
        )}
      </div>
      <div className="card-footer">
        <div className="card-signals">
          <PriorityIcon priority={ticket.priority} />
          {ticket.dueDate && (
            <span className={isOverdue(ticket) ? "overdue" : ""}>
              <CalendarDays size={12} />
              {new Date(`${ticket.dueDate}T12:00:00`).toLocaleDateString(
                undefined,
                { month: "short", day: "numeric" },
              )}
            </span>
          )}
          {subs.length > 0 && (
            <span>
              <CheckSquare size={12} />
              {subs.filter((s) => s.done).length}/{subs.length}
            </span>
          )}
          {ticket.comments?.length > 0 && (
            <span>
              <MessageSquare size={12} />
              {ticket.comments.length}
            </span>
          )}
        </div>
        <Avatar user={user} small />
      </div>
      {menu && (
        <div className="card-menu">
          <button
            onClick={() => {
              onSelect(ticket.id);
              setMenu(false);
            }}
          >
            Open task details
          </button>
          <button
            onClick={() => {
              onUpdate(
                ticket.id,
                { status: ticket.status === "Done" ? "Todo" : "Done" },
                ticket.status === "Done" ? "Reopened task" : "Completed task",
              );
              setMenu(false);
            }}
          >
            <Check size={14} />
            {ticket.status === "Done" ? "Reopen" : "Mark complete"}
          </button>
          <button
            onClick={() => {
              onUpdate(
                ticket.id,
                { blocked: !ticket.blocked },
                ticket.blocked ? "Unblocked task" : "Marked blocked",
              );
              setMenu(false);
            }}
          >
            {ticket.blocked ? "Unblock task" : "Mark blocked"}
          </button>
          <button onClick={() => setMenu(false)}>Close menu</button>
        </div>
      )}
    </article>
  );
}
function Column({
  column,
  grouping,
  users,
  onSelect,
  onUpdate,
  onCreate,
  collapsed,
  onCollapse,
  spotlight,
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `column:${column.id}`,
    data: { columnId: column.id },
  });
  return (
    <section
      ref={setNodeRef}
      data-column={column.id}
      className={`board-column ${isOver ? "drop-active" : ""} ${collapsed ? "is-collapsed" : ""}`}
      aria-label={column.name}
    >
      <header className="column-header">
        <div className="column-name">
          {grouping === "status" ? (
            <StatusIcon status={column.id} />
          ) : grouping === "user" ? (
            <Avatar user={{ name: column.name }} small />
          ) : (
            <PriorityIcon priority={Number(column.id)} />
          )}
          <h2>{column.name}</h2>
          <span className="column-count">{column.tickets.length}</span>
        </div>
        <div className="column-actions">
          <button
            className="icon-button"
            aria-label={`Add task to ${column.name}`}
            onClick={() => onCreate(dropPatch(grouping, column.id))}
          >
            <Plus size={16} />
          </button>
          <button
            className="icon-button"
            aria-label={`${collapsed ? "Expand" : "Collapse"} ${column.name}`}
            onClick={onCollapse}
          >
            <ChevronsLeft size={14} />
          </button>
        </div>
      </header>
      {!collapsed && (
        <>
          <SortableContext
            items={column.tickets.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="column-tasks">
              {column.tickets.map((t) => (
                <Ticket
                  key={t.id}
                  ticket={t}
                  users={users}
                  onSelect={onSelect}
                  onUpdate={onUpdate}
                  spotlight={spotlight}
                />
              ))}
            </div>
          </SortableContext>
          {!column.tickets.length && (
            <div className="column-empty">
              {grouping === "status" && column.id === "Done"
                ? "Good work lands here."
                : "Room for what’s next."}
            </div>
          )}
          <button
            className="add-task"
            onClick={() => onCreate(dropPatch(grouping, column.id))}
          >
            <Plus size={15} /> Add task
          </button>
        </>
      )}
    </section>
  );
}
export default function Board({
  columns,
  grouping,
  users,
  onSelect,
  onUpdate,
  onCreate,
  onMove,
  spotlight,
  collapsed,
  onCollapse,
}) {
  const [active, setActive] = useState(null);
  const scroller = useRef(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 7 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const all = columns.flatMap((c) => c.tickets);
  const drop = ({ active, over }) => {
    setActive(null);
    if (!over || active.id === over.id) return;
    const target = columns.find(
      (c) =>
        `column:${c.id}` === over.id || c.tickets.some((t) => t.id === over.id),
    );
    if (target)
      onMove(active.id, dropPatch(grouping, target.id), over.id, columns);
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={(e) => setActive(e.active.id)}
      onDragCancel={() => setActive(null)}
      onDragEnd={drop}
    >
      <div className="board-scroll" ref={scroller}>
        <div className="board-columns">
          {columns.map((c) => (
            <Column
              key={c.id}
              column={c}
              grouping={grouping}
              users={users}
              onSelect={onSelect}
              onUpdate={onUpdate}
              onCreate={onCreate}
              collapsed={collapsed.includes(c.id)}
              onCollapse={() => onCollapse(c.id)}
              spotlight={spotlight}
            />
          ))}
        </div>
      </div>
      <DragOverlay>
        {active && (
          <div className="drag-preview">
            <span>{active}</span>
            <strong>{all.find((t) => t.id === active)?.title}</strong>
          </div>
        )}
      </DragOverlay>
      <div className="board-bottom">
        <span>Drag by the grip · use task properties for precise moves</span>
        <nav className="minimap" aria-label="Board minimap">
          {columns.map((c) => (
            <button
              key={c.id}
              title={`Go to ${c.name}`}
              aria-label={`Go to ${c.name}`}
              onClick={() => {
                const target = [
                  ...scroller.current.querySelectorAll("[data-column]"),
                ].find((e) => e.dataset.column === c.id);
                if (target)
                  scroller.current.scrollTo({
                    left: target.offsetLeft - scroller.current.offsetLeft,
                    behavior: window.matchMedia?.(
                      "(prefers-reduced-motion: reduce)",
                    ).matches
                      ? "auto"
                      : "smooth",
                  });
              }}
            >
              <span
                style={{
                  height: `${Math.max(3, Math.min(c.tickets.length, 8) * 2)}px`,
                }}
              />
            </button>
          ))}
        </nav>
      </div>
    </DndContext>
  );
}
