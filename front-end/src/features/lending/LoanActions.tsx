import { useState, type FormEvent } from 'react'
import { request } from '../../api'
import { lendingError } from './lendingRequestsApi'

export type Loan = {
  id: string
  requestId: string
  game: string
  borrower: string
  startedOn: string
  dueOn: string
  returnedOn: string | null
  status: 'Active' | 'Overdue' | 'Returned'
  isExtended: boolean
  canReturn: boolean
  canExtend: boolean
}

const endpoint = '/api/lending/loans'

export function LoanAction({ loan, requestId, onSaved }: {
  loan?: Loan
  requestId?: string
  onSaved: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const dueOn = new FormData(form).get('dueOn')
    setBusy(true)
    setError('')
    try {
      await request(loan ? `${endpoint}/${loan.id}/${dueOn ? 'extension' : 'return'}` : endpoint, {
        method: 'POST',
        body: dueOn ? JSON.stringify(loan ? { dueOn } : { requestId, dueOn }) : undefined,
      })
      form.reset()
      onSaved()
    } catch (failure) {
      setError(failure instanceof Error && 'status' in failure && failure.status === 403
        ? 'Your account cannot record this loan action.'
        : lendingError(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      {error && <p className="alert alert--error" role="alert">{error}</p>}
      {(!loan || loan.canExtend) && <form className="stack" onSubmit={submit}>
        <label className="form-field">
          {loan ? 'New return date' : 'Agreed return date'}
          <input className="form-control" type="date" name="dueOn" required />
        </label>
        <button className="button button--primary" disabled={busy}>
          {loan ? 'Record extension' : 'Record handover'}
        </button>
      </form>}
      {loan?.canReturn && <form onSubmit={submit}>
        <button className="button button--secondary" disabled={busy}>Record return</button>
      </form>}
    </div>
  )
}
