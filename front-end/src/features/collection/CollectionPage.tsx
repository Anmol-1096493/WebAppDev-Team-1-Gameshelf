// Dit is de overzichtspagina van je collectie. Je kunt hier zoeken en filteren op speelstatus.
import { useState } from "react";
import type { CollectionStatus } from "../../types/CollectionGame";
import { CollectionList } from "./CollectionList";
import { useCollection } from "./useCollection";
import "./CollectionPage.css";

type CollectionPageProps = {
  onSelectGame?: (id: string) => void;
};

// Toon een duidelijk bericht wanneer de collectie nog leeg is.
function EmptyCollectionState() {
  return (
    <section className="collection-empty-state" aria-labelledby="empty-collection-title">
      <h2 id="empty-collection-title">Your collection is empty</h2>
      <p>You do not have any games in your collection yet. Add a game to get started.</p>
    </section>
  );
}

// Page component coordinating the collection view and its presentation.
// Combineer de collectiegegevens, zoekfunctie en filters op één pagina.
export function CollectionPage({ onSelectGame }: CollectionPageProps) {
  const { games, loading, error, search, setSearch } = useCollection();
  // Bewaar welke status de gebruiker wil zien; 'All' toont alle games.
  const [statusFilter, setStatusFilter] = useState<CollectionStatus | "All">("All");

  // Het statusfilter werkt op de opgehaalde lijst. Zoeken op titel gebeurt in de backend.
  const filteredGames = games.filter(
    (game) => statusFilter === "All" || game.status === statusFilter
  );

  return (
    <main className="collection-page">
      <header className="collection-page-header">
        <div>
          <p className="collection-page-eyebrow">MY GAMES</p>
          <h1>My Collection</h1>
          <p className="collection-page-description">
            View and manage the games in your personal collection.
          </p>
        </div>

        <div className="collection-page-header-actions">
          <a href="/collection-record" className="collection-add-button">
            Add Game to Collection
          </a>

          <div className="collection-count">
            <strong>{filteredGames.length}</strong>
            <span>Games</span>
          </div>
        </div>
      </header>

      {/* Filter and search controls */}
      <section className="collection-filters" aria-label="Collection filters">
        <div className="collection-filter-field">
          <label htmlFor="collection-search">Search games</label>
          <input
            id="collection-search"
            type="search"
            placeholder="Search by game name..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="collection-filter-field">
          <label htmlFor="collection-status-filter">Filter by status</label>
          <select
            id="collection-status-filter"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as CollectionStatus | "All")
            }
          >
            <option value="All">All statuses</option>
            <option value="Not Played">Not Played</option>
            <option value="In Progress">In Progress</option>
            <option value="Played">Played</option>
          </select>
        </div>
      </section>

      {error && <p className="alert alert--error">{error}</p>}
      {loading && games.length === 0 && (
        <p className="text-muted" role="status">Loading collection…</p>
      )}
      {!loading && !error && games.length === 0 && <EmptyCollectionState />}
      {games.length > 0 && (
        <CollectionList games={filteredGames} onSelectGame={onSelectGame} />
      )}
    </main>
  );
}
