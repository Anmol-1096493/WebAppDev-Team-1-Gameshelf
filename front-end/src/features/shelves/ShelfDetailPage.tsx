// Deze pagina toont de inhoud van één shelf en laat de eigenaar deze beheren.
import { useState } from "react";
import type { ShelfVisibility } from "../../types/Shelf";
import { ShelfForm } from "./ShelfForm";
import { useShelfDetail } from "./useShelfDetail";
import { collectionGameImages } from "../collection/gameImages";
import "./ShelfDetailPage.css";

type ShelfDetailPageProps = {
  shelfId?: string;
  onDeleted?: () => void;
};

// Combineer de shelfgegevens, de games en de beheerknoppen op één pagina.
export function ShelfDetailPage({
  shelfId,
  onDeleted,
}: ShelfDetailPageProps) {
  const {
    activeShelf,
    shelfGames,
    collectionGames,
    loading,
    error,
    saving,
    deleting,
    addingGame,
    removingGame,
    updateShelf,
    deleteShelf,
    addGame,
    removeGame,
  } = useShelfDetail(shelfId);

  // Bepaalt of de eigenaar de lijst met games om toe te voegen ziet.
  const [showAddGames, setShowAddGames] = useState(false);
  // Bepaalt of de shelfgegevens in een formulier aangepast worden.
  const [editing, setEditing] = useState(false);

  // Deze gegevens bepalen welke informatie en knoppen de bezoeker mag zien.
  const isPublic = activeShelf?.isPublic ?? false;
  const isOwner = activeShelf?.isOwner ?? false;

  // Sla de aangepaste shelf op en sluit het formulier als dat gelukt is.
  async function handleUpdateShelf(shelf: {
    name: string;
    description: string;
    visibility: ShelfVisibility;
  }) {
    const updated = await updateShelf(shelf);
    if (updated) setEditing(false);
  }

  // Verwijder de shelf pas nadat de gebruiker dit heeft bevestigd.
  async function handleDeleteShelf() {
    if (!activeShelf || deleting) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${activeShelf.name}"?`
    );

    if (!confirmed) return;

    const deleted = await deleteShelf();
    if (deleted) onDeleted?.();
  }

  // Voeg een game toe en sluit daarna de lijst met beschikbare games.
  async function handleAddGame(collectionRecordId: string) {
    const added = await addGame(collectionRecordId);
    if (added) setShowAddGames(false);
  }

  // Haal de game alleen van deze shelf af.
  async function handleRemoveGame(collectionRecordId: string) {
    await removeGame(collectionRecordId);
  }

  if (loading) {
    return (
      <main className="shelf-detail-page">
        <p className="text-muted">Loading shelf...</p>
      </main>
    );
  }

  if (editing && activeShelf && isOwner) {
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

  // Toon bij het toevoegen alleen games die nog niet op deze shelf staan.
  const availableGames = collectionGames.filter(
    (collectionGame) =>
      !shelfGames.some(
        (shelfGame) => shelfGame.collectionRecordId === collectionGame.id
      )
  );

  return (
    <main className="shelf-detail-page">
      <div className="shelf-back-actions">
        <a href="/shelves" className="shelf-back-button">
          Back to Shelves
        </a>
      </div>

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

        <div className="shelf-detail-actions">
          <span
            className={`shelf-visibility-badge ${
              isPublic ? "is-public" : "is-private"
            }`}
          >
            {isPublic ? "Public" : "Private"}
          </span>

          {isOwner ? (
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
                disabled={deleting || addingGame}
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
          ) : (
            <p className="text-muted">This is a public shelf shared by another member.</p>
          )}
        </div>
      </header>

      {error && <p className="alert alert--error">{error}</p>}

      {isOwner && showAddGames && (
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
                    disabled={addingGame}
                  >
                    {addingGame ? "Adding..." : "Add to Shelf"}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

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

                    {isOwner && (
                      <>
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
                      </>
                    )}

                    {isOwner && (
                      <button
                        type="button"
                        className="shelf-game-remove-button"
                        onClick={() => handleRemoveGame(game.collectionRecordId)}
                        disabled={removingGame}
                      >
                        {removingGame ? "Removing..." : "Remove"}
                      </button>
                    )}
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
