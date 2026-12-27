import { useEffect, useState } from "react";
import { request, type CollectionRecord } from "../../api";
import type { CollectionGame, CollectionStatus } from "../../types/CollectionGame";
import { collectionGameImages } from "./gameImages";

// Convert the backend status number to the frontend status text.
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

export function useCollection() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [games, setGames] = useState<CollectionGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Wait until typing pauses before sending a search request to the API.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  // Load collection records; title search is performed by the backend.
  useEffect(() => {
    let ignore = false;

    async function loadCollection() {
      setLoading(true);
      setError(null);

      try {
        const query = debouncedSearch.trim();
        const path = query
          ? `/api/collections?search=${encodeURIComponent(query)}`
          : "/api/collections";
        const records = await request<CollectionRecord[]>(path);

        if (!ignore) {
          const mappedGames: CollectionGame[] = records.map((record) => ({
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
          }));

          setGames(mappedGames);
        }
      } catch (err) {
        console.error(err);
        if (!ignore) {
          setError("Could not load your collection. Please try again.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadCollection();

    // Prevent an older search response from overwriting newer results.
    return () => {
      ignore = true;
    };
  }, [debouncedSearch]);

  return { games, loading, error, search, setSearch };
}
