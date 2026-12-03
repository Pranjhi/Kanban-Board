import { useState, useEffect, useMemo, useCallback } from "react";
import { readSaved, STORAGE_KEY, validSnapshot, materialize } from "./model";
const API = "https://api.quicksell.co/v1/internal/frontend-assignment";
export default function useWorkspace() {
  const [snapshot] = useState(() => {
    const saved = readSaved(STORAGE_KEY, null);
    return saved &&
      validSnapshot(saved) &&
      saved.edits &&
      Array.isArray(saved.created) &&
      saved.created.every((t) => validSnapshot({ tickets: [t], users: [] })) &&
      Array.isArray(saved.deleted) &&
      Array.isArray(saved.activity)
      ? saved
      : null;
  });
  const [base, setBase] = useState(snapshot?.tickets || []);
  const [users, setUsers] = useState(snapshot?.users || []);
  const [edits, setEdits] = useState(snapshot?.edits || {});
  const [created, setCreated] = useState(snapshot?.created || []);
  const [deleted, setDeleted] = useState(snapshot?.deleted || []);
  const [activity, setActivity] = useState(snapshot?.activity || []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(Boolean(snapshot));
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    (async () => {
      try {
        const response = await fetch(API, { signal: controller.signal });
        if (!response.ok)
          throw new Error(
            "Unable to load tickets. Check your connection and retry.",
          );
        const data = await response.json();
        if (!validSnapshot(data))
          throw new Error(
            "The ticket service returned an unexpected response.",
          );
        if (!controller.signal.aborted) {
          setBase(data.tickets);
          setUsers(data.users);
          setLoaded(true);
        }
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e.message || "Unable to load tickets.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          tickets: base,
          users,
          edits,
          created,
          deleted,
          activity,
        }),
      );
      setStorageError("");
    } catch {
      setStorageError(
        "Browser storage is unavailable or full. Changes will last only for this session.",
      );
    }
  }, [base, users, edits, created, deleted, activity, loaded]);
  const tickets = useMemo(
    () => materialize(base, edits, created, deleted),
    [base, edits, created, deleted],
  );
  const record = useCallback(
    (task, message, extra = {}) =>
      setActivity((a) =>
        [
          {
            id:
              window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
            taskId: task.id,
            title: task.title,
            message,
            at: new Date().toISOString(),
            ...extra,
          },
          ...a,
        ].slice(0, 200),
      ),
    [],
  );
  const update = (id, patch, message = "Updated task") => {
    const task = tickets.find((t) => t.id === id);
    if (!task) return;
    const keys = Object.keys(patch).filter(
      (k) => JSON.stringify(task[k]) !== JSON.stringify(patch[k]),
    );
    if (!keys.length) return;
    if (created.some((t) => t.id === id))
      setCreated((a) =>
        a.map((t) => (t.id === id ? { ...t, ...patch, id } : t)),
      );
    else setEdits((a) => ({ ...a, [id]: { ...a[id], ...patch } }));
    record(task, message, {
      from: task.status,
      to: patch.status || task.status,
    });
  };
  const create = (values) => {
    if (!values.title?.trim()) return null;
    const task = {
      id: `TDM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      title: values.title.trim(),
      status: "Todo",
      priority: 0,
      userId: "",
      tag: [],
      description: "",
      subtasks: [],
      comments: [],
      ...values,
    };
    setCreated((a) => [...a, task]);
    setLoaded(true);
    record(task, "Created task");
    return task.id;
  };
  const remove = (id) => {
    const task = tickets.find((t) => t.id === id);
    if (!task) return;
    setDeleted((a) => [...a, id]);
    record(task, "Deleted task");
  };
  return {
    tickets,
    users,
    activity,
    loading,
    error,
    storageError,
    loaded,
    update,
    create,
    remove,
    retry: () => setAttempt((a) => a + 1),
  };
}
