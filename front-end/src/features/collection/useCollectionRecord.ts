import { useEffect, useState } from "react";
import { request, type CollectionRecord, type Game } from "../../api";
import type {
  CollectionFormInput,
  CollectionGameDetail,
  CollectionStatus,
} from "../../types/CollectionGame";
import { collectionGameImages } from "./gameImages";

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

function toCollectionGameDetail(record: CollectionRecord): CollectionGameDetail {
  return {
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
  };
}

export function useCollectionRecord(gameId?: number | string) {
  const [game, setGame] = useState<CollectionGameDetail | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [loadingRecord, setLoadingRecord] = useState(gameId !== undefined);
  const [loadingGames, setLoadingGames] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Load the selected collection record when this hook is used for its detail page.
  useEffect(() => {
    let ignore = false;

    async function loadRecord() {
      if (gameId === undefined) {
        setLoadingRecord(false);
        return;
      }

      setLoadingRecord(true);
      setError(null);

      try {
        const records = await request<CollectionRecord[]>("/api/collections");
        const record = records.find((item) => item.id === String(gameId));

        if (!ignore) {
          setGame(record ? toCollectionGameDetail(record) : null);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load game details. Please try again."
          );
        }
      } finally {
        if (!ignore) setLoadingRecord(false);
      }
    }

    loadRecord();

    return () => {
      ignore = true;
    };
  }, [gameId]);

  // Load catalogue games for the create and edit forms.
  useEffect(() => {
    let ignore = false;

    async function loadGames() {
      setLoadingGames(true);

      try {
        const records = await request<Game[]>("/api/games");
        if (!ignore) setGames(records);
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Could not load games.");
        }
      } finally {
        if (!ignore) setLoadingGames(false);
      }
    }

    loadGames();

    return () => {
      ignore = true;
    };
  }, []);

  async function createRecord(record: CollectionFormInput): Promise<boolean> {
    if (saving) return false;

    setSaving(true);
    setError(null);

    try {
      await request<unknown>("/api/collections", {
        method: "POST",
        body: JSON.stringify({
          gameId: record.gameId || undefined,
          newGame: record.newGame,
          photoDataUrl: record.photoDataUrl,
          status: mapStatusToNumber(record.status),
          playCount: record.playCount,
          rating: record.rating,
          note: record.notes,
        }),
      });

      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not add game to collection."
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function updateRecord(record: CollectionFormInput): Promise<boolean> {
    if (!game || saving) return false;

    setSaving(true);
    setError(null);

    try {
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

      setGame(toCollectionGameDetail(updated));
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update collection record."
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(): Promise<boolean> {
    if (!game || deleting) return false;

    setDeleting(true);
    setError(null);

    try {
      await request<unknown>(`/api/collections/${game.id}`, {
        method: "DELETE",
      });
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove game from collection."
      );
      setDeleting(false);
      return false;
    }
  }

  return {
    game,
    games,
    loadingRecord,
    loadingGames,
    error,
    saving,
    deleting,
    createRecord,
    updateRecord,
    deleteRecord,
    setError,
  };
}
