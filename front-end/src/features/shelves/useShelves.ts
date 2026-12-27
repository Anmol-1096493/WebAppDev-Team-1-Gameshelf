import { useEffect, useState } from "react";
import { request } from "../../api";
import type { Shelf, ShelfVisibility } from "../../types/Shelf";

export function useShelves() {
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function loadShelves() {
      setLoading(true);
      setError(null);

      try {
        const records = await request<Shelf[]>("/api/shelves");
        if (!ignore) setShelves(records);
      } catch (err) {
        console.error(err);
        if (!ignore) setError("Could not load your shelves. Please try again.");
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadShelves();
    return () => {
      ignore = true;
    };
  }, []);

  async function createShelf(shelf: {
    name: string;
    description: string;
    visibility: ShelfVisibility;
  }) {
    if (creating) return;

    try {
      setCreating(true);
      setError(null);

      const createdShelf = await request<Shelf>("/api/shelves", {
        method: "POST",
        body: JSON.stringify({
          name: shelf.name,
          description: shelf.description,
          isPublic: shelf.visibility === "Public",
        }),
      });

      setShelves((currentShelves) => [...currentShelves, createdShelf]);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create shelf.");
      return false;
    } finally {
      setCreating(false);
    }
  }

  return { shelves, loading, creating, error, setError, createShelf };
}
