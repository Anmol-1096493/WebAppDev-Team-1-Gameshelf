import { useEffect, useState } from "react";
import { request, type CollectionRecord } from "../../api";
import type { Shelf, ShelfVisibility } from "../../types/Shelf";

export type ShelfGame = {
  collectionRecordId: string;
  gameId: string;
  gameTitle: string;
  playCount: number;
  rating: number | null;
  note: string;
};

export function useShelfDetail(shelfId?: string) {
  const [activeShelf, setActiveShelf] = useState<Shelf | null>(null);
  const [shelfGames, setShelfGames] = useState<ShelfGame[]>([]);
  const [collectionGames, setCollectionGames] = useState<CollectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingGame, setAddingGame] = useState(false);
  const [removingGame, setRemovingGame] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadShelf() {
      if (!shelfId) {
        setError("No shelf selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const [shelves, records, games] = await Promise.all([
          request<Shelf[]>("/api/shelves"),
          request<CollectionRecord[]>("/api/collections"),
          request<ShelfGame[]>(`/api/shelves/${shelfId}/games`),
        ]);

        if (ignore) return;

        const selectedShelf = shelves.find((shelf) => shelf.id === shelfId);
        if (!selectedShelf) {
          setActiveShelf(null);
          setError("Shelf not found.");
          return;
        }

        setActiveShelf(selectedShelf);
        setCollectionGames(records);
        setShelfGames(games);
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Could not load shelf.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadShelf();

    return () => {
      ignore = true;
    };
  }, [shelfId]);

  async function updateShelf(shelf: {
    name: string;
    description: string;
    visibility: ShelfVisibility;
  }) {
    if (!shelfId || !activeShelf || saving) return false;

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
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update shelf.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function deleteShelf() {
    if (!shelfId || !activeShelf || deleting) return false;

    try {
      setDeleting(true);
      setError(null);
      await request<void>(`/api/shelves/${shelfId}`, { method: "DELETE" });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete shelf.");
      setDeleting(false);
      return false;
    }
  }

  async function addGame(collectionRecordId: string) {
    if (!shelfId || addingGame) return false;

    try {
      setAddingGame(true);
      setError(null);
      await request<void>(`/api/shelves/${shelfId}/games`, {
        method: "POST",
        body: JSON.stringify({ collectionRecordId }),
      });

      const games = await request<ShelfGame[]>(`/api/shelves/${shelfId}/games`);
      setShelfGames(games);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add game.");
      return false;
    } finally {
      setAddingGame(false);
    }
  }

  async function removeGame(collectionRecordId: string) {
    if (!shelfId || removingGame) return false;

    try {
      setRemovingGame(true);
      setError(null);
      await request<void>(
        `/api/shelves/${shelfId}/games/${collectionRecordId}`,
        { method: "DELETE" }
      );

      setShelfGames((currentGames) =>
        currentGames.filter((game) => game.collectionRecordId !== collectionRecordId)
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove game.");
      return false;
    } finally {
      setRemovingGame(false);
    }
  }

  return {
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
  };
}
