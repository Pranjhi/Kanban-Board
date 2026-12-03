import { summarize, PRIORITIES } from "./model";
// Deliberately deterministic. Replace this adapter with a server endpoint for a real LLM.
// Never put provider credentials in this browser bundle.
export async function assist({ action, tickets, task, prompt }) {
  const s = summarize(tickets);
  if (action === "subtasks") {
    const subject = task?.description?.trim() || task?.title || prompt;
    return {
      text: `A rule-based checklist for “${subject.slice(0, 120)}”. Review it before adding.`,
      subtasks: [
        `Clarify acceptance criteria for ${task?.title || "this task"}`,
        "Implement the smallest complete change",
        "Test edge cases and document the result",
      ],
    };
  }
  if (action === "blockers")
    return {
      text:
        s.blocked || s.overdue
          ? `${s.blocked} tasks are marked blocked; ${s.overdue} unfinished tasks are overdue. Review ownership and next steps for these tasks.`
          : "No tasks are marked blocked or overdue. This does not establish that the project has no blockers; add dates and blocker flags to improve this signal.",
    };
  if (action === "priority") {
    const suggestion = task?.blocked
      ? 3
      : /security|payment|vulnerability|outage/i.test(task?.title || "")
        ? 4
        : 2;
    return {
      text: `Suggested priority: ${PRIORITIES[suggestion]}. This rule checks the blocker flag and title keywords only; confirm actual impact before applying.`,
      priority: suggestion,
    };
  }
  if (action === "create") {
    const title = prompt
      .trim()
      .replace(/^(please\s+)?(create|add)\s+(a\s+)?(task\s+)?(to\s+)?/i, "")
      .trim();
    return {
      text: "Parsed the text into a task title. Review and edit the task before creating it.",
      draft: {
        title: title || prompt,
        status: "Todo",
        priority: /urgent/i.test(prompt) ? 4 : 0,
      },
    };
  }
  return {
    text: `${s.done} of ${s.total} tasks complete (${s.percent}%). ${s.active} in progress, ${s.blocked} marked blocked, and ${s.overdue} overdue. ${s.total ? "Review high-priority unfinished tasks and keep work in progress manageable." : "Create a task to begin."} This summary uses current board data only.`,
  };
}
