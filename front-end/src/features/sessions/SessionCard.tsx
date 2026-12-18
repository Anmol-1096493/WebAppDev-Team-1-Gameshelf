import type { SessionSummary } from '../../types/Session'
import { formatDate, formatTime } from './sessionUtils'

// Eén sessiekaart met locatie, host en bezette plaatsen.
export function SessionCard({ session: s, onSelect }: {
  session: SessionSummary
  onSelect: (id: string) => void
}) {
  const isFull = s.confirmedSeats >= s.capacity
  const status = s.isCancelled ? 'Cancelled' : isFull ? 'Full' : 'Seats available'
  const statusClass = s.isCancelled ? 'cancelled' : isFull ? 'full' : 'available'

  return (
    <li className={`card session-card ${s.isCancelled ? 'is-cancelled' : ''}`}>
      <div
        className="session-card__clickable"
        role="button"
        tabIndex={0}
        onClick={() => onSelect(s.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelect(s.id)
          }
        }}
      >
        <div className="card__header">
          <div className="session-card__heading">
            <h3 className="session-card__title">{s.title}</h3>
            <span className={`session-status session-status--${statusClass}`}>{status}</span>
          </div>
          <p className="text-muted session-card__host">Hosted by {s.hostName}</p>
        </div>
        <div className="card__body">
          <p className="session-card__meta">
            <span className="session-icon session-icon--calendar" aria-hidden="true" />
            <time dateTime={s.startAt}>{formatDate(s.startAt)} · {formatTime(s.startAt)}</time>
          </p>
          <p className="session-card__meta">
            <span className="session-icon session-icon--location" aria-hidden="true" />
            <span>{s.place}</span>
          </p>
          <div className="cluster cluster--tight">
            <span className={`badge ${s.isCancelled ? 'badge--highlight' : 'badge--info'}`}>
              {s.confirmedSeats}/{s.capacity} seats
            </span>
            {s.waitingCount > 0 && (
              <span className="badge badge--available">{s.waitingCount} waiting</span>
            )}
          </div>
          <div
            className="seat-bar"
            aria-label={`${s.confirmedSeats} of ${s.capacity} seats confirmed`}
          >
            <div
              className="seat-bar__fill"
              style={{ width: `${Math.min(100, (s.confirmedSeats / s.capacity) * 100)}%` }}
            />
          </div>
        </div>
      </div>
      <footer className="card__footer">

        <button
          type="button"
          className="button button--secondary"
          onClick={() => onSelect(s.id)}
        >
          View
        </button>
      </footer>
    </li>
  )
}
