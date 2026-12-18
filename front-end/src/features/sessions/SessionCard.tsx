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
  const date = new Date(s.startAt)
  const day = date.toLocaleDateString(undefined, { day: 'numeric' })
  const month = date.toLocaleDateString(undefined, { month: 'short' })
  const weekday = date.toLocaleDateString(undefined, { weekday: 'long' })

  return (
    <li className={`card session-card ${s.isCancelled ? 'is-cancelled' : ''}`}>
      <div className="session-card__content">
        <time className="session-card__date" dateTime={s.startAt} aria-label={formatDate(s.startAt)}>
          <span className="session-card__day">{day}</span>
          <span className="session-card__month">{month}</span>
        </time>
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
            <time dateTime={s.startAt}>{weekday} · {formatTime(s.startAt)}</time>
          </p>
          <p className="session-card__meta">
            <span className="session-icon session-icon--location" aria-hidden="true" />
            <span>{s.place}</span>
          </p>
        </div>
      </div>
      <footer className="card__footer">
        <p className="session-card__seats">
          {s.confirmedSeats} of {s.capacity} seats filled
          {s.waitingCount > 0 && <span> · {s.waitingCount} waiting</span>}
        </p>
        <button
          type="button"
          className="button button--secondary session-card__details"
          aria-label={`Details for ${s.title}`}
          onClick={() => onSelect(s.id)}
        >
          Details <span aria-hidden="true">→</span>
        </button>
      </footer>
    </li>
  )
}
