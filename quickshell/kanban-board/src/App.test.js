import { render, screen, fireEvent, within } from '@testing-library/react';
import App from './App';

const data = {
  users: [{ id: 'u1', name: 'Alice' }],
  tickets: [
    { id: 'a', title: 'Alpha', priority: 1, userId: 'u1', status: 'Todo' },
    { id: 'b', title: 'Zulu', priority: 4, userId: 'u1', status: 'Done' },
  ],
};
beforeEach(() => { global.fetch = jest.fn(); });
afterEach(() => { jest.restoreAllMocks(); delete global.fetch; });

test('loads the API and switches grouping and ordering through the controls', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => data });
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Alice' })).toBeInTheDocument();
  const column = screen.getByRole('region', { name: 'Alice' });
  expect(within(column).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Zulu', 'Alpha']);
  fireEvent.click(screen.getByRole('button', { name: /display/i }));
  fireEvent.change(screen.getByLabelText('Grouping:'), { target: { value: 'status' } });
  expect(screen.getByRole('region', { name: 'Todo' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Done' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Grouping:'), { target: { value: 'user' } });
  fireEvent.change(screen.getByLabelText('Ordering:'), { target: { value: 'title' } });
  expect(within(screen.getByRole('region', { name: 'Alice' })).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Alpha', 'Zulu']);
  expect(screen.getByRole('img', { name: 'Status: Todo' })).toBeInTheDocument();
});
test('shows failed HTTP responses without crashing', async () => {
  fetch.mockResolvedValue({ ok: false });
  render(<App />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load tickets');
});
test('rejects malformed API responses', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => ({}) });
  render(<App />);
  expect(await screen.findByRole('alert')).toHaveTextContent('unexpected response');
});
test('shows an empty state for an empty board', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => ({ users: [], tickets: [] }) });
  render(<App />);
  expect(await screen.findByText('No tickets available.')).toBeInTheDocument();
});
test('aborts the request when the board is unmounted', () => {
  let signal;
  fetch.mockImplementation((url, options) => { signal = options.signal; return new Promise(() => {}); });
  const { unmount } = render(<App />);
  unmount();
  expect(signal.aborted).toBe(true);
});
