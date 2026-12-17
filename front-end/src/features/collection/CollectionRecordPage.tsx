import { useEffect, useState } from "react";
import { request, type Game } from "../../api";
import type { CollectionStatus } from "../../types/CollectionGame";
import { CollectionRecordForm } from "./CollectionRecordForm";

type CollectionRecordPageProps = {
  onCreated: () => void;
};

export function CollectionRecordPage({
  onCreated,
}: CollectionRecordPageProps) {
  const [games, setGames] = useState<Game[]>([]);
  const [loadingGames, setLoadingGames] = useState(true);
  const [gameError, setGameError] = useState<string | null>(null);

  useEffect(() => {
    async function loadGames() {
      try {
        const records = await request<Game[]>("/api/games");
        setGames(records);
      } catch (err) {
        setGameError(
          err instanceof Error ? err.message : "Could not load games."
        );
      } finally {
        setLoadingGames(false);
      }
    }

    loadGames();
  }, []);

  async function handleSubmitRecord(record: {
    gameId: string;
    status: CollectionStatus;
    playCount: number;
    rating: number | null;
    notes: string;
  }) {
    try {
      await request<unknown>("/api/collections", {
        method: "POST",
        body: JSON.stringify({
          gameId: record.gameId,
        }),
      });

      onCreated();
    } catch (err) {
      setGameError(
        err instanceof Error
          ? err.message
          : "Could not add game to collection."
      );
    }
  }

  return (
    <main className="collection-detail-page">
      <a href="/collections" className="collection-detail-back-link">
        Back to My Collection
      </a>

      <CollectionRecordForm
        games={games}
        loadingGames={loadingGames}
        gameError={gameError}
        onSubmitRecord={handleSubmitRecord}
      />
    </main>
  );
}
