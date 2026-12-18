import { useEffect, useState } from 'react'
import { request, type Game } from '../../api'

export function CataloguePage() {
  const [games, setGames] = useState<Game[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    request<Game[]>('/api/games', { signal: controller.signal })
      .then(setGames)
      .catch(() => {
        if (!controller.signal.aborted) setError('Could not load the catalogue. Please refresh to try again.')
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  const filtered = games.filter(game =>
    `${game.title} ${game.publisher} ${game.category}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <section aria-labelledby="page-title">
      <p className="eyebrow">Discover board games</p>
      <h1 id="page-title">Catalogue</h1>
      <p className="text-muted">Explore the games in our catalogue and find your next game night favourite.</p>
      <div className="mock-toolbar">
        <label htmlFor="catalogue-search">Search by title, publisher or category</label>
        <input id="catalogue-search" type="search" value={search}
          onChange={event => setSearch(event.target.value)} placeholder="Search games…" />
      </div>
      {loading && <p role="status">Loading games…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && <>
        <p className="text-muted">{filtered.length} games</p>
        {filtered.length === 0 && <p>No games found.</p>}
        <ul className="mock-grid" role="list">
          {filtered.map(game => (
            <li key={game.id} className="card game-card">
              <div className="game-card__cover catalogue-cover">
                {game.imageUrl ? <img src={game.imageUrl} alt={`${game.title} board game`} loading="lazy" /> : <span>No photo available</span>}
              </div>
              <div className="card__header">
                <p className="eyebrow">{game.category}</p>
                <h2 className="game-card__title">{game.title}</h2>
              </div>
              <div className="card__body">
                <p>{game.publisher} · {game.releaseYear}</p>
                <p className="text-muted">{game.edition} · {game.language}</p>
                <div className="cluster cluster--tight">
                  <span className="badge badge--info">{game.minPlayers}–{game.maxPlayers} players</span>
                  <span className="badge badge--info">{game.playingTimeMinutes} min</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </>}
    </section>
  )
}
