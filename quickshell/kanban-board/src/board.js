const PRIORITIES = ['No priority', 'Low', 'Medium', 'High', 'Urgent'];
const priorityOf = (ticket) => Number.isInteger(ticket.priority) && ticket.priority >= 0 && ticket.priority <= 4 ? ticket.priority : 0;

// Sort ticket data before grouping; column objects have no title or priority.
export function buildColumns(tickets, users, grouping, sorting) {
  const names = new Map(users.map((user) => [user.id, user.name]));
  const ordered = [...tickets].sort((a, b) => {
    if (sorting === 'priority') {
      const difference = priorityOf(b) - priorityOf(a);
      if (difference) return difference;
    }
    return (a.title || '').localeCompare(b.title || '');
  });
  const columns = new Map();
  for (const ticket of ordered) {
    let key;
    let name;
    if (grouping === 'status') {
      key = name = ticket.status || 'Unassigned';
    } else if (grouping === 'priority') {
      key = priorityOf(ticket);
      name = PRIORITIES[key];
    } else {
      key = ticket.userId || null;
      name = names.get(key) || (key ? `Unknown user (${key})` : 'Unassigned');
    }
    if (!columns.has(key)) columns.set(key, { id: String(key), name, tickets: [] });
    columns.get(key).tickets.push(ticket);
  }
  return [...columns.entries()]
    .sort(([a], [b]) => grouping === 'priority' ? b - a : 0)
    .map(([, column]) => column);
}
