// Deze hook haalt een shelf en de games erop op en regelt de acties voor die shelf.
import { useEffect, useState } from "react";
import type { CollectionRecord } from "../../api";
import * as collectionsApi from "../../api/collections";
import * as shelvesApi from "../../api/shelves";
import type { ShelfGame } from "../../api/shelves";
import type { Shelf, ShelfVisibility } from "../../types/Shelf";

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
          shelvesApi.getAll(),
          collectionsApi.getAll(),
          shelvesApi.getGames(shelfId),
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

      const updatedShelf = await shelvesApi.update(shelfId, shelf);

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
      await shelvesApi.remove(shelfId);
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
      await shelvesApi.addGame(shelfId, collectionRecordId);

      const games = await shelvesApi.getGames(shelfId);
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
      await shelvesApi.removeGame(shelfId, collectionRecordId);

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
