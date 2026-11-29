
import { useEffect, useState } from "react";
import { request, type CollectionRecord } from "../../api";
import type { CollectionGameDetail, CollectionStatus } from "../../types/CollectionGame";
import { collectionGameImages } from "./gameImages";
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

type CollectionDetailPageProps = {
  gameId?: number | string;
};

// Detail page fetching a collection record from the backend
export function CollectionDetailPage({ gameId }: CollectionDetailPageProps) {
  const [game, setGame] = useState<CollectionGameDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
              image: collectionGameImages[record.gameId] ?? "",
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

  if (loading) {
    return (
      <main className="collection-detail-page">
        <p className="text-muted">Loading game details…</p>
      </main>
    );
  }

  if (error || !game) {
    return (
      <main className="collection-detail-page">
        <a href="/collections" className="collection-detail-back-link">
          ← Back to My Collection
        </a>
        <p className="alert alert--error">
          {error ?? "Game not found."}
        </p>
      </main>
    );
  }

  return (
    <main className="collection-detail-page">
      <a href="/collections" className="collection-detail-back-link">
        ← Back to My Collection
      </a>

      <section className="collection-detail-card">
        <div className="collection-detail-image-wrapper">
          <img
            src={game.image}
            alt={`${game.title} board game`}
            className="collection-detail-image"
          />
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
        </div>
      </section>
    </main>
  );
}
