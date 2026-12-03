import React, { useEffect, useState } from 'react';
import 'font-awesome/css/font-awesome.min.css';
import './App.css';
import Card from './card';
import { buildColumns } from './board';

function KanbanBoard() {
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);
  const [grouping, setGrouping] = useState('user');
  const [sorting, setSorting] = useState('priority');
  const [isDisplayed, setDisplay] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function loadTickets() {
      try {
        const response = await fetch('https://api.quicksell.co/v1/internal/frontend-assignment', { signal: controller.signal });
        if (!response.ok) throw new Error('Unable to load tickets. Please try again later.');
        const data = await response.json();
        if (!Array.isArray(data.tickets) || !Array.isArray(data.users)) {
          throw new Error('The ticket service returned an unexpected response.');
        }
        if (!controller.signal.aborted) {
          setTickets(data.tickets);
          setUsers(data.users);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure.message || 'Unable to load tickets.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadTickets();
    return () => controller.abort();
  }, []);

  const columns = buildColumns(tickets, users, grouping, sorting);
  return (
    <div className="kanban-board">
      <div className="header">
        <div className="controls">
          <button type="button" className="display" aria-expanded={isDisplayed} onClick={() => setDisplay(!isDisplayed)}>
            <i className={`fa fa-caret-${isDisplayed ? 'up' : 'down'}`} aria-hidden="true" /> Display
          </button>
          {isDisplayed && (
            <div>
              <label>Grouping:
                <select className="select" value={grouping} onChange={(event) => setGrouping(event.target.value)}>
                  <option value="user">User</option>
                  <option value="status">Status</option>
                  <option value="priority">Priority</option>
                </select>
              </label>
              <br />
              <label>Ordering:
                <select className="select" value={sorting} onChange={(event) => setSorting(event.target.value)}>
                  <option value="priority">Priority</option>
                  <option value="title">Title</option>
                </select>
              </label>
            </div>
          )}
        </div>
      </div>
      {loading && <p role="status">Loading tickets…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && !tickets.length && <p role="status">No tickets available.</p>}
      <div className="columns">
        {columns.map((column) => (
          <section className="column" key={column.id} aria-label={column.name}>
            <h2>{column.name}</h2>
            {column.tickets.map((ticket) => <Card key={ticket.id} ticket={ticket} />)}
          </section>
        ))}
      </div>
    </div>
  );
}
export default KanbanBoard;
