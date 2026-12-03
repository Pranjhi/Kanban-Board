import React from 'react';

function Card({ ticket }) {
  const done = ticket.status === 'Done' || ticket.status === 'Completed';
  return (
    <div className="card">
      <i className={`fa fa-${done ? 'check-circle' : 'clock-o'}`} role="img" aria-label={`Status: ${ticket.status || 'Unassigned'}`} />
      <h3>{ticket.title}</h3>
      <p>{ticket.description}</p>
    </div>
  );
}
export default Card;
