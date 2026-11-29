
import { useEffect, useState } from "react";
import { request, type CollectionRecord } from "../../api";
import type { Shelf, ShelfVisibility } from "../../types/Shelf";
import { ShelfForm } from "./ShelfForm";
import "./ShelfDetailPage.css";

type ShelfDetailPageProps = {
  shelfId?: string;
  onDeleted?: () => void;
};

type ShelfGame = {
  collectionRecordId: string;
  gameId: string;
  gameTitle: string;
  playCount: number;
  rating: number | null;
  note: string;
};

export function ShelfDetailPage({
  shelfId,
  onDeleted,
}: ShelfDetailPageProps) {
  const [activeShelf, setActiveShelf] = useState<Shelf | null>(null);
  const [shelfGames, setShelfGames] = useState<ShelfGame[]>([]);
  const [collectionGames, setCollectionGames] = useState<CollectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddGames, setShowAddGames] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!shelfId) {
      setError("No shelf selected.");
      setLoading(false);
      return;
    }

    async function loadShelf() {
      try {
        const shelves = await request<Shelf[]>("/api/shelves");
        const records = await request<CollectionRecord[]>("/api/collections");
        setCollectionGames(records);

        const selectedShelf = shelves.find((shelf) => shelf.id === shelfId);

        if (!selectedShelf) {
          setError("Shelf not found.");
          return;
        }

        const games = await request<ShelfGame[]>(
          `/api/shelves/${shelfId}/games`
        );

        setActiveShelf(selectedShelf);
        setShelfGames(games);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load shelf."
        );
      } finally {
        setLoading(false);
      }
    }

    loadShelf();
  }, [shelfId]);

  const isPublic = activeShelf?.isPublic ?? false;

  async function handleUpdateShelf(shelf: {
    name: string;
    description: string;
    visibility: ShelfVisibility;
  }) {
    if (!shelfId || !activeShelf) return;

    try {
      setSaving(true);
      setError(null);

      const updatedShelf = await request<Shelf>(`/api/shelves/${shelfId}`, {
        method: "PUT",
        body: JSON.stringify({
          name: shelf.name,
          description: shelf.description,
          isPublic: shelf.visibility === "Public",
        }),
      });

      setActiveShelf(updatedShelf);
      setEditing(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update shelf."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteShelf() {
    if (!shelfId || !activeShelf || deleting) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${activeShelf.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError(null);

      await request<void>(`/api/shelves/${shelfId}`, {
        method: "DELETE",
      });

      onDeleted?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete shelf."
      );
      setDeleting(false);
    }
  }

  async function handleRemoveGame(collectionRecordId: string) {
    if (!shelfId) return;

    try {
      await request<void>(
        `/api/shelves/${shelfId}/games/${collectionRecordId}`,
        { method: "DELETE" }
      );

      setShelfGames((currentGames) =>
        currentGames.filter(
          (game) => game.collectionRecordId !== collectionRecordId
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove game."
      );
    }
  }

  async function handleAddGame(collectionRecordId: string) {
    if (!shelfId) return;

    try {
      await request<void>(
        `/api/shelves/${shelfId}/games`,
        {
          method: "POST",
          body: JSON.stringify({ collectionRecordId }),
        }
      );

      const games = await request<ShelfGame[]>(
        `/api/shelves/${shelfId}/games`
      );

      setShelfGames(games);
      setShowAddGames(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not add game."
      );
    }
  }

  if (loading) {
    return (
      <main className="shelf-detail-page">
        <p className="text-muted">Loading shelf...</p>
      </main>
    );
  }

  if (editing && activeShelf) {
    return (
      <main className="shelf-detail-page">
        <button
          type="button"
          className="shelf-add-button"
          onClick={() => setEditing(false)}
          disabled={saving}
        >
          Cancel editing
        </button>

        {error && <p className="alert alert--error">{error}</p>}

        {saving && <p role="status">Saving changes...</p>}

        <ShelfForm
          mode="edit"
          initialShelf={activeShelf}
          onSubmitShelf={handleUpdateShelf}
        />
      </main>
    );
  }

  return (
    <main className="shelf-detail-page">
      <header className="shelf-detail-header">
        <div>
          <p className="shelf-detail-eyebrow">
            {isPublic ? "PUBLIC SHELF" : "PRIVATE SHELF"}
          </p>

          <h1>{activeShelf?.name ?? "Shelf not found"}</h1>

          <p className="shelf-detail-description">
            {activeShelf?.description ?? ""}
          </p>
        </div>

        <div className="shelf-detail-actions">
          <div className="shelf-detail-top-actions">
            <span
              className={`shelf-visibility-badge ${
                isPublic ? "is-public" : "is-private"
              }`}
            >
              {isPublic ? "Public" : "Private"}
            </span>

            <button
              type="button"
              className="shelf-delete-button"
              onClick={handleDeleteShelf}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete Shelf"}
            </button>
          </div>

          <div className="shelf-detail-buttons">
            <button
              type="button"
              className="shelf-add-button"
              onClick={() => {
                setEditing(true);
                setShowAddGames(false);
              }}
              disabled={deleting}
            >
              Edit Shelf
            </button>

            <button
              type="button"
              className="shelf-add-button"
              onClick={() => setShowAddGames((current) => !current)}
              disabled={deleting}
            >
              {showAddGames ? "Cancel" : "Add Game"}
            </button>
          </div>
        </div>
      </header>

      {error && <p className="alert alert--error">{error}</p>}

      <section className="shelf-game-list" aria-labelledby="shelf-games-title">
        <div className="shelf-game-list-header">
          <h2 id="shelf-games-title">Games on this shelf</h2>
          <span>{shelfGames.length} games</span>
        </div>

        {showAddGames && (
          <div className="shelf-game-items">
            {collectionGames
              .filter(
                (collectionGame) =>
                  !shelfGames.some(
                    (shelfGame) =>
                      shelfGame.collectionRecordId === collectionGame.id
                  )
              )
              .map((game) => (
                <article className="shelf-game-item" key={game.id}>
                  <div>
                    <h3>{game.gameTitle}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddGame(game.id)}
                  >
                    Add to Shelf
                  </button>
                </article>
              ))}
          </div>
        )}

        <div className="shelf-game-items">
          {shelfGames.map((game) => (
            <article
              className="shelf-game-item"
              key={game.collectionRecordId}
            >
              <div>
                <h3>{game.gameTitle}</h3>

                <p>
                  <strong>Plays:</strong> {game.playCount}
                </p>
                <p>
                  <strong>Rating:</strong> {game.rating ?? "Not rated"}
                </p>
                {game.note && (
                  <p>
                    <strong>Note:</strong> {game.note}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleRemoveGame(game.collectionRecordId)}
              >
                Remove
              </button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
