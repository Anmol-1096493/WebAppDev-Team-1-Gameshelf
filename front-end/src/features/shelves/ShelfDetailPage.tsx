
import { useEffect, useState } from "react";
import { request, type CollectionRecord } from "../../api";
import type { Shelf, ShelfVisibility } from "../../types/Shelf";
import { ShelfForm } from "./ShelfForm";
import { collectionGameImages } from "../collection/gameImages";
import "./ShelfDetailPage.css";

type ShelfDetailPageProps = {
  shelfId?: string;
  onDeleted?: () => void;
};

// Extra information about a game displayed on a shelf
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

  // Control the visibility of the add-games form and edit mode
  const [showAddGames, setShowAddGames] = useState(false);
  const [editing, setEditing] = useState(false);

  // Track ongoing save and delete requests
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Load the selected shelf, the user's collection and its games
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

        // Find the selected shelf using its ID
        const selectedShelf = shelves.find((shelf) => shelf.id === shelfId);

        if (!selectedShelf) {
          setError("Shelf not found.");
          return;
        }

        // Load all games currently assigned to this shelf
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

  // Check whether the current shelf is public or private
  const isPublic = activeShelf?.isPublic ?? false;

  // Update the shelf details through the backend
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

  // Ask for confirmation before deleting the shelf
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

  // Remove a game from the current shelf
  async function handleRemoveGame(collectionRecordId: string) {
    if (!shelfId) return;

    try {
      await request<void>(
        `/api/shelves/${shelfId}/games/${collectionRecordId}`,
        { method: "DELETE" }
      );

      // Update the displayed games without reloading the page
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

  // Add a game from the user's collection to the current shelf
  async function handleAddGame(collectionRecordId: string) {
    if (!shelfId) return;

    try {
      await request<void>(`/api/shelves/${shelfId}/games`, {
        method: "POST",
        body: JSON.stringify({ collectionRecordId }),
      });

      // Reload the shelf games so the newly added game appears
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

  // Show a loading message while the shelf data is being retrieved
  if (loading) {
    return (
      <main className="shelf-detail-page">
        <p className="text-muted">Loading shelf...</p>
      </main>
    );
  }

  // Show the shelf form when the user chooses to edit the shelf
  if (editing && activeShelf) {
    return (
      <main className="shelf-detail-page">
        <div className="shelf-edit-actions">
          <button
            type="button"
            className="shelf-add-button"
            onClick={() => setEditing(false)}
            disabled={saving}
          >
            Cancel editing
          </button>
        </div>

        {error && <p className="alert alert--error">{error}</p>}

        {saving && <p role="status">Saving changes...</p>}

        <ShelfForm
          mode="edit"
          initialShelf={activeShelf}
          isSubmitting={saving}
          onSubmitShelf={handleUpdateShelf}
        />
      </main>
    );
  }

  // Find collection games that have not yet been added to this shelf
  const availableGames = collectionGames.filter(
    (collectionGame) =>
      !shelfGames.some(
        (shelfGame) =>
          shelfGame.collectionRecordId === collectionGame.id
      )
  );

  return (
    <main className="shelf-detail-page">
      {/* Link back to the shelves overview */}
      <div className="shelf-back-actions">
        <a href="/shelves" className="shelf-back-button">
          Back to Shelves
        </a>
      </div>

      {/* Shelf title, description and management actions */}
      <header className="shelf-detail-header">
        <div className="shelf-detail-heading">
          <p className="shelf-detail-eyebrow">
            {isPublic ? "PUBLIC SHELF" : "PRIVATE SHELF"}
          </p>

          <h1>{activeShelf?.name ?? "Shelf not found"}</h1>

          <p className="shelf-detail-description">
            {activeShelf?.description ?? ""}
          </p>
        </div>

        {/* Keep the visibility badge and shelf actions together */}
        <div className="shelf-detail-actions">
          <span
            className={`shelf-visibility-badge ${
              isPublic ? "is-public" : "is-private"
            }`}
          >
            {isPublic ? "Public" : "Private"}
          </span>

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

            <button
              type="button"
              className="shelf-delete-button"
              onClick={handleDeleteShelf}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete Shelf"}
            </button>
          </div>
        </div>
      </header>

      {error && <p className="alert alert--error">{error}</p>}

      {/* Show games from the collection that can be added to this shelf */}
      {showAddGames && (
        <section className="shelf-add-games" aria-labelledby="add-games-title">
          <h2 id="add-games-title">Add games from your collection</h2>

          {availableGames.length === 0 ? (
            <p className="text-muted">
              There are no more games available to add.
            </p>
          ) : (
            <div className="shelf-game-items">
              {availableGames.map((game) => (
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
        </section>
      )}

      {/* Display the games currently assigned to this shelf */}
      <section className="shelf-game-list" aria-labelledby="shelf-games-title">
        <div className="shelf-game-list-header">
          <h2 id="shelf-games-title">Games on this shelf</h2>
          <span>{shelfGames.length} games</span>
        </div>

        {shelfGames.length === 0 ? (
          <p className="text-muted">
            No games have been added to this shelf yet.
          </p>
        ) : (
          <div className="shelf-game-items">
            {shelfGames.map((game) => {
              // Get the same cover image used by the Collection page
              const gameImage = collectionGameImages[game.gameId];

              return (
                <article
                  className="shelf-game-card"
                  key={game.collectionRecordId}
                >
                  <div className="shelf-game-image-wrapper">
                    {gameImage ? (
                      <img
                        src={gameImage}
                        alt={`${game.gameTitle} board game`}
                        className="shelf-game-image"
                      />
                    ) : (
                      <div className="shelf-game-image-placeholder">
                        No image available
                      </div>
                    )}
                  </div>

                  <div className="shelf-game-content">
                    <h3>{game.gameTitle}</h3>

                    <div className="shelf-game-meta">
                      <span>
                        <strong>Plays:</strong> {game.playCount}
                      </span>

                      <span>
                        <strong>Rating:</strong>{" "}
                        {game.rating !== null
                          ? `${game.rating}/10`
                          : "Not rated"}
                      </span>
                    </div>

                    {game.note && (
                      <div className="shelf-game-notes">
                        <strong>Notes:</strong>
                        <p>{game.note}</p>
                      </div>
                    )}

                    <button
                      type="button"
                      className="shelf-game-remove-button"
                      onClick={() =>
                        handleRemoveGame(game.collectionRecordId)
                      }
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
