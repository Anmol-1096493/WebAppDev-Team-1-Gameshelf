// Deze pagina toont één game uit je collectie en laat je de gegevens aanpassen of verwijderen.
import { useState } from "react";
import type { CollectionFormInput } from "../../types/CollectionGame";
import { CollectionRecordForm } from "./CollectionRecordForm";
import { useCollectionRecord } from "./useCollectionRecord";
import "./CollectionDetailPage.css";

type CollectionDetailPageProps = {
  gameId?: number | string;
  onDeleted: () => void;
};

// The page handles presentation; collection data and API actions live in the feature hook.
export function CollectionDetailPage({
  gameId,
  onDeleted,
}: CollectionDetailPageProps) {
  const {
    game,
    games,
    loadingRecord,
    error,
    saving,
    deleting,
    updateRecord,
    deleteRecord,
    setError,
  } = useCollectionRecord(gameId);
  // Bepaalt of de pagina de gegevens toont of het bewerkformulier.
  const [editing, setEditing] = useState(false);

  // Sla de wijzigingen op en sluit het formulier als dat gelukt is.
  async function handleUpdateRecord(record: CollectionFormInput) {
    const updated = await updateRecord(record);
    if (updated) setEditing(false);
  }

  // Vraag eerst om bevestiging en verwijder daarna het collectie-item.
  async function handleDeleteRecord() {
    if (!game || deleting) return;

    const confirmed = window.confirm(
      "Are you sure you want to remove \"" + game.title + "\" from your collection?"
    );

    if (!confirmed) return;

    const deleted = await deleteRecord();
    if (deleted) onDeleted();
  }

  if (loadingRecord) {
    return (
      <main className="collection-detail-page">
        <p className="text-muted">Loading game details…</p>
      </main>
    );
  }

  if (!game || (error && !editing)) {
    return (
      <main className="collection-detail-page">
        <a href="/collections" className="collection-detail-back-link">
          Back to My Collection
        </a>

        <p className="alert alert--error">
          {error ?? "Game not found."}
        </p>
      </main>
    );
  }

  if (editing) {
    return (
      <main className="collection-detail-page">
        <a
          href="#"
          className="collection-detail-back-link"
          onClick={(event) => {
            event.preventDefault();
            setError(null);
            setEditing(false);
          }}
        >
          Back to game details
        </a>

        {saving && <p role="status">Saving changes...</p>}

        <CollectionRecordForm
          mode="edit"
          games={games}
          loadingGames={saving}
          gameError={error}
          initialRecord={game}
          onSubmitRecord={handleUpdateRecord}
        />
      </main>
    );
  }

  return (
    <main className="collection-detail-page">
      <a href="/collections" className="collection-detail-back-link">
        Back to My Collection
      </a>

      <section className="collection-detail-card">
        <div className="collection-detail-image-wrapper">
          {game.image ? (
            <img
              src={game.image}
              alt={game.title + " board game"}
              className="collection-detail-image"
            />
          ) : (
            <span className="text-muted">No photo available</span>
          )}
        </div>

        <div className="collection-detail-content">
          <p className="collection-detail-eyebrow">COLLECTION RECORD</p>

          <h1>{game.title}</h1>

          <p className="collection-detail-edition">{game.edition}</p>

          <dl className="collection-detail-game-info">
            <div>
              <dt>Owner</dt>
              <dd>{game.owner}</dd>
            </div>

            <div>
              <dt>Players</dt>
              <dd>{game.minPlayers}–{game.maxPlayers}</dd>
            </div>

            <div>
              <dt>Playing time</dt>
              <dd>{game.playingTimeMinutes} minutes</dd>
            </div>
          </dl>

          <p className="collection-detail-status">
            <strong>Status:</strong> {game.status}
          </p>

          <dl className="collection-detail-stats">
            <div>
              <dt>Play count</dt>
              <dd>{game.playCount}</dd>
            </div>

            <div>
              <dt>Rating</dt>
              <dd>{game.rating !== null ? game.rating + "/10" : "Not rated"}</dd>
            </div>
          </dl>

          <div className="collection-detail-notes">
            <h2>Notes</h2>
            <p>{game.notes}</p>
          </div>

          <div className="collection-detail-actions">
            <button type="button" onClick={() => setEditing(true)}>
              Edit Collection Record
            </button>

            <button
              type="button"
              onClick={handleDeleteRecord}
              disabled={deleting}
            >
              {deleting ? "Removing..." : "Delete from Collection"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
