
import { useEffect, useState } from "react";
import { request, type CollectionRecord } from "../../api";
import type { CollectionGame, CollectionStatus } from "../../types/CollectionGame";
import { CollectionList } from "./CollectionList";
import { collectionGameImages } from "./gameImages";
import "./CollectionPage.css";

type CollectionPageProps = {
  onSelectGame?: (id: string) => void;
};

// Convert the backend status number to the frontend status text
function mapStatus(status: CollectionRecord["status"]): CollectionStatus {
  switch (status) {
    case 0:
      return "Not Played";
    case 1:
      return "In Progress";
    case 2:
      return "Played";
  }
}

function EmptyCollectionState() {
  return (
    <section className="collection-empty-state" aria-labelledby="empty-collection-title">
      <h2 id="empty-collection-title">Your collection is empty</h2>
      <p>You do not have any games in your collection yet. Add a game to get started.</p>
    </section>
  );
}

// Page component connecting the collection API to the original layout
export function CollectionPage({ onSelectGame }: CollectionPageProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<CollectionStatus | "All">("All");
  const [games, setGames] = useState<CollectionGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load the signed-in member's collection from the backend
  useEffect(() => {
    let ignore = false;

    async function loadCollection() {
      setLoading(true);
      setError(null);

      try {
        const records = await request<CollectionRecord[]>("/api/collections");

        // Only update state if this request is still the most recent one
        if (!ignore) {
          const mappedGames: CollectionGame[] = records.map((record) => ({
            id: record.id,
            gameId: record.gameId,
            title: record.gameTitle,
            image: record.imageUrl ?? collectionGameImages[record.gameId] ?? "",
            hasCustomPhoto: record.hasCustomPhoto,
            edition: record.edition,
            minPlayers: record.minPlayers,
            maxPlayers: record.maxPlayers,
            playingTimeMinutes: record.playingTimeMinutes,
            status: mapStatus(record.status),
            playCount: record.playCount,
            rating: record.rating,
            notes: record.note,
          }));

          setGames(mappedGames);
        }
      } catch (err) {
        console.error(err);
        if (!ignore) {
          setError("Could not load your collection. Please try again.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadCollection();

    // Mark current request as outdated when the component unmounts
    return () => {
      ignore = true;
    };
  }, []);

  if (loading) {
    return (
      <main className="collection-page">
        <p className="text-muted">Loading games…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="collection-page">
        <p className="alert alert--error">{error}</p>
      </main>
    );
  }

  // Filter games locally based on search and status dropdown
  const filteredGames = games.filter((game) => {
    const matchesSearch = game.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "All" || game.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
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

      {games.length === 0 ? (
        <EmptyCollectionState />
      ) : (
        <CollectionList games={filteredGames} onSelectGame={onSelectGame} />
      )}
    </main>
  );
}
