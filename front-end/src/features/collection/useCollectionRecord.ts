// Deze hook haalt de gegevens van één collectie-item op en regelt toevoegen, aanpassen en verwijderen.
import { useEffect, useState } from "react";
import { request, type CollectionRecord, type Game } from "../../api";
import * as collectionsApi from "../../api/collections";
import type {
  CollectionFormInput,
  CollectionGameDetail,
  CollectionStatus,
} from "../../types/CollectionGame";
import { collectionGameImages } from "./gameImages";

// Zet de statuswaarde uit de backend om naar de tekst die de frontend gebruikt.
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

// Zet de API-gegevens om naar het formaat dat de detailpagina en het formulier gebruiken.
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

// Deze hook regelt het ophalen en opslaan van één collectie-item.
export function useCollectionRecord(gameId?: number | string) {
  const [game, setGame] = useState<CollectionGameDetail | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [loadingRecord, setLoadingRecord] = useState(gameId !== undefined);
  const [loadingGames, setLoadingGames] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Haal het gekozen collectie-item op als deze hook op de detailpagina wordt gebruikt.
  useEffect(() => {
    let ignore = false;

    // Haal het gekozen collectie-item op voor de detailpagina.
    async function loadRecord() {
      if (gameId === undefined) {
        setLoadingRecord(false);
        return;
      }

      setLoadingRecord(true);
      setError(null);

      try {
        const records = await collectionsApi.getAll();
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

  // Haal de catalogusgames op die in het formulier gekozen kunnen worden.
  useEffect(() => {
    let ignore = false;

    // Haal de beschikbare catalogusgames op voor het formulier.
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

  // Sla een nieuw collectie-item op via de API.
  async function createRecord(record: CollectionFormInput): Promise<boolean> {
    if (saving) return false;

    setSaving(true);
    setError(null);

    try {
      await collectionsApi.create({
        gameId: record.gameId || undefined,
        newGame: record.newGame,
        photoDataUrl: record.photoDataUrl,
        status: record.status,
        playCount: record.playCount,
        rating: record.rating,
        note: record.notes,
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

  // Sla wijzigingen van het huidige collectie-item op.
  async function updateRecord(record: CollectionFormInput): Promise<boolean> {
    if (!game || saving) return false;

    setSaving(true);
    setError(null);

    try {
      const updated = await collectionsApi.update(game.id, {
        status: record.status,
        playCount: record.playCount,
        rating: record.rating,
        note: record.notes,
        photoDataUrl: record.photoDataUrl,
        removePhoto: record.removePhoto,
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

  // Verwijder het huidige collectie-item uit de collectie.
  async function deleteRecord(): Promise<boolean> {
    if (!game || deleting) return false;

    setDeleting(true);
    setError(null);

    try {
      await collectionsApi.remove(game.id);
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
