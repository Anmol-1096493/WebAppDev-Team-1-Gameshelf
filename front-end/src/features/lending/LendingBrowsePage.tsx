import { useEffect, useState } from 'react'
import { ApiError } from '../../api'
import BoxDetailPage from '../../pages/BoxDetailPage'
import LendingListPage from './LendingListPage'
import { getBox, listBoxes, type LendingBox } from './lendingApi'

type LoadState =
  | { kind: 'loading' | 'error' | 'not-found' }
  | { kind: 'list'; boxes: LendingBox[] }
  | { kind: 'detail'; box: LendingBox }

export default function LendingBrowsePage({ boxId }: { boxId?: string }) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const result: LoadState = boxId
          ? { kind: 'detail', box: await getBox(boxId, controller.signal) }
          : { kind: 'list', boxes: await listBoxes(controller.signal) }
        if (!controller.signal.aborted) setState(result)
      } catch (error) {
        if (controller.signal.aborted) return
        setState({ kind: boxId && error instanceof ApiError && error.status === 404 ? 'not-found' : 'error' })
      }
    }

    void load()
    return () => controller.abort()
  }, [boxId, attempt])

  switch (state.kind) {
    case 'list':
      return <LendingListPage boxes={state.boxes} />
    case 'detail':
      return <BoxDetailPage box={state.box} />
    case 'loading':
      return <p role="status">Loading lending boxes…</p>
    case 'not-found':
      return <section><h1>Box not found</h1><a href="/lending">Back to lending</a></section>
    case 'error':
      return (
        <section>
          <h1>Lending</h1>
          <p className="alert alert--error" role="alert">Could not load lending data.</p>
          <button className="button button--secondary" type="button" onClick={() => {
            setState({ kind: 'loading' })
            setAttempt(attempt + 1)
          }}>Try again</button>
        </section>
      )
  }
}
