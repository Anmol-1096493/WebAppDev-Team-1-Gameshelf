// Deze hook haalt je collectie op en regelt het zoeken en omzetten van de gegevens voor de pagina.
import { useEffect, useState } from "react";
import type { CollectionRecord } from "../../api";
import * as collectionsApi from "../../api/collections";
import type { CollectionGame, CollectionStatus } from "../../types/CollectionGame";
import { collectionGameImages } from "./gameImages";

// Zet de status uit de backend om naar de tekst die de frontend gebruikt.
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

// Deze hook houdt de collectie, laadstatus, foutmelding en zoekterm bij.
export function useCollection() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [games, setGames] = useState<CollectionGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Wacht 300 milliseconden na het typen voordat de zoekopdracht wordt bijgewerkt.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  // Haal de collectie op. Het zoeken op gametitel gebeurt in de backend.
  useEffect(() => {
    let ignore = false;

    // Haal de collectie op en werk de lijst, laadstatus en eventuele foutmelding bij.
    async function loadCollection() {
      setLoading(true);
      setError(null);

      try {
        const records = await collectionsApi.getAll(debouncedSearch);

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
