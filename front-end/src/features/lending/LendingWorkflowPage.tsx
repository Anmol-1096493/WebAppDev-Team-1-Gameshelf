import { useEffect, useState } from 'react'
import { lendingError, lendingRequests, type CatalogueEdition, type LoanRequest } from './lendingRequestsApi'
import { request } from '../../api'
import { LoanAction, type Loan } from './LoanActions'
import './LendingPages.css'
import './LendingWorkflowPage.css'

const statuses = ['Pending', 'Approved', 'Rejected'] as const
const listLoans = (signal: AbortSignal) => request<Loan[]>('/api/lending/loans', { signal })

function OfferBoxForm() {
  const [description, setDescription] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [games, setGames] = useState<CatalogueEdition[] | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedId, setSavedId] = useState('')
  const invalid = submitted && !description.trim()

  useEffect(() => {
    const controller = new AbortController()
    lendingRequests.catalogue(controller.signal).then(setGames).catch((failure) => {
      if (!controller.signal.aborted) setError(lendingError(failure))
    })
    return () => controller.abort()
  }, [])

  return (
    <form className="card card__body stack lending-workflow__form" onSubmit={async (event) => {
      event.preventDefault()
      if (saving || savedId) return
      setSubmitted(true)
      setError('')
      if (!description.trim()) return
      const fields = new FormData(event.currentTarget)
      setSaving(true)
      try {
        const box = await lendingRequests.offer(String(fields.get('game')), Number(fields.get('condition')), description)
        setSavedId(box.id)
      } catch (failure) {
        setError(lendingError(failure))
      } finally {
        setSaving(false)
      }
    }}>
      <div className="form-field">
        <label className="form-label" htmlFor="offer-game">Catalogue game</label>
        <select className="form-control" id="offer-game" name="game" required defaultValue="" disabled={!games?.length}>
          <option value="" disabled>Select a game edition</option>
          {games?.map((game) => <option key={game.id} value={game.id}>{game.title} ({game.edition} · {game.language})</option>)}
        </select>
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="offer-condition">Condition</label>
        <select className="form-control" id="offer-condition" name="condition" required defaultValue="">
          <option value="" disabled>Select a condition</option>
          {['As new', 'Good', 'Used', 'Worn'].map((condition, index) => <option key={condition} value={index}>{condition}</option>)}
        </select>
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="offer-description">Condition description (required)</label>
        <textarea className="form-control" id="offer-description" value={description} maxLength={1000}
          aria-required="true" aria-invalid={invalid || undefined}
          aria-describedby={invalid ? 'offer-description-error' : undefined}
          onChange={(event) => {
            setDescription(event.target.value)
            setSubmitted(false)
          }} />
        {invalid && <p className="form-error" id="offer-description-error" role="alert">Describe the condition of this physical box.</p>}
      </div>
      {!games && !error && <p role="status">Loading catalogue…</p>}
      {games?.length === 0 && <p>No catalogue editions available.</p>}
      {error && <p className="alert alert--error" role="alert">{error}</p>}
      <button className="button button--primary" type="submit" disabled={!games?.length || saving || !!savedId}>
        {saving ? 'Saving…' : 'Offer this box'}
      </button>
      {savedId && <p role="status">Box listed. <a href={`/lending/boxes/${savedId}`}>View your box</a></p>}
    </form>
  )
}

function RequestViews() {
  const [started, setStarted] = useState<string[]>([])
  const [items, setItems] = useState<LoanRequest[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([lendingRequests.list(controller.signal), listLoans(controller.signal)]).then(([requests, loans]) => {
      setStarted(loans.map((loan) => loan.requestId))
      setItems(requests)
    }).catch((failure) => {
      if (!controller.signal.aborted) setLoadError(lendingError(failure))
    })
    return () => controller.abort()
  }, [version])

  function refresh() {
    setItems(null)
    setLoadError('')
    setVersion((previous) => previous + 1)
  }

  async function decide(id: string, approve: boolean) {
    setBusy(true)
    setActionError('')
    try {
      await lendingRequests.decide(id, approve)
    } catch (failure) {
      setActionError(lendingError(failure))
    } finally {
      refresh()
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      {actionError && <p className="alert alert--error" role="alert">{actionError}</p>}
      {loadError && <div><p role="alert">{loadError}</p><button type="button" className="button button--secondary" onClick={refresh}>Try again</button></div>}
      {!items && !loadError && <p role="status">Loading requests…</p>}
      {items && [true, false].map((incoming) => {
        const group = items.filter((item) => item.incoming === incoming)
        return (
          <section key={String(incoming)}>
            <h2>{incoming ? 'Incoming requests' : 'Outgoing requests'}</h2>
            {group.length === 0 ? <p>No requests yet.</p> : (
              <ul className="lending-grid lending-workflow__requests">
                {group.map((item) => (
                  <li className="card card__body stack" key={item.id}>
                    <a href={`/lending/boxes/${item.boxId}`}>{item.game}</a>
                    <p>{incoming ? `Requested by ${item.requester}` : `Offered by ${item.owner}`}</p>
                    <span className="condition">{statuses[item.status]}</span>
                    {item.incoming && item.status === 1 && (started.includes(item.id)
                      ? <a href="/lending/loans">View loans</a>
                      : <LoanAction requestId={item.id} onSaved={refresh} />)}
                    {incoming && item.status === 0 && <div className="cluster">
                      <button type="button" className="button button--primary" disabled={busy} onClick={() => void decide(item.id, true)}>Approve</button>
                      <button type="button" className="button button--secondary" disabled={busy} onClick={() => void decide(item.id, false)}>Reject</button>
                    </div>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}

function LoanDetails() {
  const [loans, setLoans] = useState<Loan[] | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    listLoans(controller.signal).then(setLoans).catch((failure) => {
      if (!controller.signal.aborted) setError(lendingError(failure))
    })
    return () => controller.abort()
  }, [version])

  function refresh() {
    setLoans(null)
    setError('')
    setVersion((previous) => previous + 1)
  }

  if (error) return <div><p role="alert">{error}</p><button className="button button--secondary" onClick={refresh}>Try again</button></div>
  if (!loans) return <p role="status">Loading loans…</p>
  if (!loans.length) return <p>No loans yet.</p>

  return (
    <div className="stack">
      {loans.map((loan) => (
        <article className="card card__body stack lending-workflow__form" key={loan.id}>
          <div className="cluster">
            <h2>{loan.game}</h2>
            <span className="condition">{loan.status}</span>
            {loan.isExtended && <span className="condition">Extended</span>}
          </div>
          <dl className="box-facts">
            <div><dt>Borrower</dt><dd>{loan.borrower}</dd></div>
            <div><dt>Start date</dt><dd>{loan.startedOn}</dd></div>
            <div><dt>Agreed return date</dt><dd>{loan.dueOn}</dd></div>
            {loan.returnedOn && <div><dt>Returned on</dt><dd>{loan.returnedOn}</dd></div>}
          </dl>
          {(loan.canReturn || loan.canExtend) && <LoanAction loan={loan} onSaved={refresh} />}
        </article>
      ))}
    </div>
  )
}

export default function LendingWorkflowPage({ view }: { view: string }) {
  const title = view === 'offer' ? 'Offer a box' : view === 'requests' ? 'Lending requests' : 'Loans'

  return (
    <section aria-labelledby="lending-workflow-title">
      <a className="back-link" href="/lending">← Back to lending</a>
      <h1 id="lending-workflow-title">{title}</h1>
      {view === 'offer' ? <OfferBoxForm /> : view === 'requests' ? <RequestViews /> : <LoanDetails />}
    </section>
  )
}
