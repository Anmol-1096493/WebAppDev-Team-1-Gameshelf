// Deze hook haalt een shelf en de games erop op en regelt de acties voor die shelf.
import { useEffect, useState } from "react";
import type { CollectionRecord } from "../../api";
import * as collectionsApi from "../../api/collections";
import * as shelvesApi from "../../api/shelves";
import type { ShelfGame } from "../../api/shelves";
import type { Shelf, ShelfVisibility } from "../../types/Shelf";

// Deze hook bewaart de gegevens van één shelf en voert de acties op die shelf uit.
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

  // Laad de shelf, de games erop en de eigen collectie wanneer de gekozen shelf verandert.
  useEffect(() => {
    let ignore = false;

    // Haal de gekozen shelf, de games erop en je eigen collectie op.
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

  // Pas de naam, beschrijving of zichtbaarheid van de eigen shelf aan.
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

  // Verwijder de huidige shelf.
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

  // Voeg een game uit de eigen collectie toe aan deze shelf.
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

  // Haal een game van deze shelf af, zonder de game uit de collectie te verwijderen.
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
