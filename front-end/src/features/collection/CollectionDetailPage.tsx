
import { useEffect, useState } from "react";
import { request, type CollectionRecord, type Game } from "../../api";
import type {
  CollectionFormInput,
  CollectionGameDetail,
  CollectionStatus,
} from "../../types/CollectionGame";
import { collectionGameImages } from "./gameImages";
import { CollectionRecordForm } from "./CollectionRecordForm";
import "./CollectionDetailPage.css";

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

// Convert the frontend status text to the backend status number
function mapStatusToNumber(status: CollectionStatus): number {
  switch (status) {
    case "Not Played":
      return 0;
    case "In Progress":
      return 1;
    case "Played":
      return 2;
  }
}

type CollectionDetailPageProps = {
  gameId?: number | string;
  onDeleted: () => void;
};

// Detail page fetching a collection record from the backend
export function CollectionDetailPage({
  gameId,
  onDeleted,
}: CollectionDetailPageProps) {
  const [game, setGame] = useState<CollectionGameDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [games, setGames] = useState<Game[]>([]);

  // Load the selected collection record from the backend
  useEffect(() => {
    let ignore = false;

    async function loadGame() {
      try {
        setLoading(true);
        setError(null);

        const records = await request<CollectionRecord[]>("/api/collections");
        const record = records.find((item) => item.id === String(gameId));

        if (!ignore) {
          if (!record) {
            setGame(null);
          } else {
            setGame({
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
              owner: "You",
              players: "Not available",
              time: "Not available",
            });
          }
        }
      } catch (err) {
        console.error(err);
        if (!ignore) {
          setError("Could not load game details. Please try again.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadGame();

    // Mark current request as outdated when the component unmounts
    return () => {
      ignore = true;
    };
  }, [gameId]);

  // Load games for the edit form
  useEffect(() => {
    async function loadGames() {
      try {
        const records = await request<Game[]>("/api/games");
        setGames(records);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load games."
        );
      }
    }

    loadGames();
  }, []);

  async function handleUpdateRecord(record: CollectionFormInput) {
    if (!game) return;

    try {
      setSaving(true);
      setError(null);

      const updated = await request<CollectionRecord>(`/api/collections/${game.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status: mapStatusToNumber(record.status),
          playCount: record.playCount,
          rating: record.rating,
          note: record.notes,
          photoDataUrl: record.photoDataUrl,
          removePhoto: record.removePhoto,
        }),
      });

      setGame({
        ...game,
        image: updated.imageUrl ?? collectionGameImages[updated.gameId] ?? "",
        hasCustomPhoto: updated.hasCustomPhoto,
        status: mapStatus(updated.status),
        playCount: updated.playCount,
        rating: updated.rating,
        notes: updated.note,
      });

      setEditing(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update collection record."
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete the collection record
  async function handleDeleteRecord() {
    if (!game || deleting) return;

    const confirmed = window.confirm(
      `Are you sure you want to remove "${game.title}" from your collection?`
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError(null);

      await request<unknown>(`/api/collections/${game.id}`, {
        method: "DELETE",
      });

      onDeleted();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not remove game from collection."
      );
      setDeleting(false);
    }
  }

  if (loading) {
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
          {game.image ? <img
            src={game.image}
            alt={`${game.title} board game`}
            className="collection-detail-image"
          /> : <span className="text-muted">No photo available</span>}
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
              <dd>{game.rating !== null ? `${game.rating}/10` : "Not rated"}</dd>
            </div>
          </dl>

          <div className="collection-detail-notes">
            <h2>Notes</h2>
            <p>{game.notes}</p>
          </div>

          <div className="collection-detail-actions">
            <button
              type="button"
              onClick={() => setEditing(true)}
            >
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
