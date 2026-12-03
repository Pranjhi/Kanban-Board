import { buildColumns } from './board';

const users = [{ id: 'u1', name: 'Alice' }, { id: 'u2', name: 'Bob' }];
const tickets = [
  { id: 'a', title: 'Alpha', userId: 'u1', priority: 1, status: 'Todo' },
  { id: 'b', title: 'Zulu', userId: 'u1', priority: 4, status: 'Todo' },
  { id: 'c', title: 'Beta', userId: 'u2', priority: 2, status: 'Done' },
];

test('groups by API userId and resolves names from users', () => {
  const columns = buildColumns(tickets, users, 'user', 'priority');
  expect(columns.map((c) => c.name)).toEqual(['Alice', 'Bob']);
  expect(columns[0].tickets.map((t) => t.id)).toEqual(['b', 'a']);
});
test('orders tickets by title within each status column', () => {
  const columns = buildColumns(tickets, users, 'status', 'title');
  expect(columns.find((c) => c.name === 'Todo').tickets.map((t) => t.id)).toEqual(['a', 'b']);
});
test('orders priority columns from urgent to low', () => {
  expect(buildColumns(tickets, users, 'priority', 'title').map((c) => c.name)).toEqual(['Urgent', 'Medium', 'Low']);
});
test('keeps different users with the same name in separate columns', () => {
  expect(buildColumns(tickets, users.map((u) => ({ ...u, name: 'Alex' })), 'user', 'title')).toHaveLength(2);
});
test('handles missing and unknown user IDs', () => {
  const input = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B', userId: 'missing' }];
  expect(buildColumns(input, [], 'user', 'title').map((c) => c.name)).toEqual(['Unassigned', 'Unknown user (missing)']);
});
test('does not mutate API data', () => {
  const original = JSON.parse(JSON.stringify(tickets));
  buildColumns(tickets, users, 'status', 'priority');
  expect(tickets).toEqual(original);
});
test('status labels cannot collide with object prototype properties', () => {
  expect(buildColumns([{ id: 'a', status: '__proto__' }], [], 'status', 'title')[0].name).toBe('__proto__');
});
test('empty ticket data has no columns', () => {
  expect(buildColumns([], [], 'user', 'priority')).toEqual([]);
});
