import { useState } from 'react'
import { lendingBoxes } from '../../data/lendingBoxes'
import './LendingPages.css'
import './LendingWorkflowPage.css'

const requests = [
  { id: 1, game: 'Catan', member: 'Eva', status: 'Pending' },
  { id: 2, game: 'Azul', member: 'Mark', status: 'Approved' },
  { id: 3, game: 'Azul', member: 'Lisa', status: 'Rejected' },
] as const

const loans = [
  { game: 'Splendor', borrower: 'Tom', start: '1 December 2026', due: '22 December 2026', status: 'Extended', canExtend: false, note: 'This loan has already been extended once.' },
  { game: 'Ticket to Ride', borrower: 'Eva', start: '10 November 2026', due: '1 December 2026', status: 'Overdue', canExtend: false, note: 'Overdue loans cannot be extended.' },
  { game: 'Carcassonne', borrower: 'Lisa', start: '2 December 2026', due: '16 December 2026', status: 'On time', canExtend: true, note: 'This loan is eligible for an extension.' },
] as const

function OfferBoxForm() {
  const [description, setDescription] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const invalid = submitted && !description.trim()

  return (
    <form className="card card__body stack lending-workflow__form" onSubmit={(event) => {
      event.preventDefault()
      setSubmitted(true)
    }}>
      <div className="form-field">
        <label className="form-label" htmlFor="offer-game">Catalogue game</label>
        <select className="form-control" id="offer-game" required defaultValue="">
          <option value="" disabled>Select a game edition</option>
          {lendingBoxes.map((box) => <option key={box.id} value={box.id}>{box.game} ({box.edition})</option>)}
        </select>
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="offer-condition">Condition</label>
        <select className="form-control" id="offer-condition" required defaultValue="">
          <option value="" disabled>Select a condition</option>
          {['As new', 'Good', 'Used', 'Worn'].map((condition) => <option key={condition}>{condition}</option>)}
        </select>
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="offer-description">Condition description (required)</label>
        <textarea className="form-control" id="offer-description" value={description}
          aria-required="true" aria-invalid={invalid || undefined}
          aria-describedby={invalid ? 'offer-description-error' : undefined}
          onChange={(event) => {
            setDescription(event.target.value)
            setSubmitted(false)
          }} />
        {invalid && <p className="form-error" id="offer-description-error" role="alert">Describe the condition of this physical box.</p>}
      </div>
      <button className="button button--primary" type="submit">Preview listing</button>
      {submitted && !invalid && <p className="alert alert--success" role="status">Listing preview validated. Demo data only.</p>}
    </form>
  )
}

function LoanDetails() {
  const [index, setIndex] = useState(0)
  const [feedback, setFeedback] = useState('')
  const loan = loans[index] ?? loans[0]

  return (
    <article className="card card__body stack lending-workflow__form">
      <div className="form-field">
        <label className="form-label" htmlFor="loan-example">Example loan</label>
        <select className="form-control" id="loan-example" value={index} onChange={(event) => {
          setIndex(Number(event.target.value))
          setFeedback('')
        }}>
          {loans.map((item, position) => <option key={item.game} value={position}>{item.game} ({item.status})</option>)}
        </select>
      </div>
      <div className="cluster"><h2>{loan.game}</h2><span className="condition">{loan.status}</span></div>
      <dl className="box-facts">
        <div><dt>Borrower</dt><dd>{loan.borrower}</dd></div>
        <div><dt>Start date</dt><dd>{loan.start}</dd></div>
        <div><dt>Agreed return date</dt><dd>{loan.due}</dd></div>
      </dl>
      <p id="extension-note">{loan.note}</p>
      <div className="cluster">
        <button className="button button--primary" type="button" onClick={() => setFeedback('Demo only. A return would be recorded after the box is handed back.')}>Record return</button>
        <button className="button button--secondary" type="button" disabled={!loan.canExtend}
          aria-describedby="extension-note" onClick={() => setFeedback('Demo only. The borrower would propose a new return date.')}>Request extension</button>
      </div>
      <div role="status">{feedback}</div>
    </article>
  )
}

export default function LendingWorkflowPage({ view }: { view: string }) {
  const title = view === 'offer' ? 'Offer a box' : view === 'requests' ? 'Incoming requests' : 'Active loan details'

  return (
    <section aria-labelledby="lending-workflow-title">
      <a className="back-link" href="/lending">← Back to lending</a>
      <h1 id="lending-workflow-title">{title}</h1>
      <p className="text-muted">Lending demo · sample data</p>
      {view === 'offer' ? <OfferBoxForm /> : view === 'requests' ? (
        <ul className="lending-grid lending-workflow__requests">
          {requests.map((request) => (
            <li className="card card__body" key={request.id}>
              <h2>{request.game}</h2>
              <p>Requested by {request.member}</p>
              <span className="condition">{request.status}</span>
            </li>
          ))}
        </ul>
      ) : <LoanDetails />}
    </section>
  )
}
