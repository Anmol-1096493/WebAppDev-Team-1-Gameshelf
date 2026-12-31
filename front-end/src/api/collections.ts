// Dit bestand verstuurt verzoeken voor de spellencollectie naar de backend.
import { request } from "./http";
import type { CollectionRecord } from "../api";
import type {
  CollectionStatus,
  NewGameInput,
} from "../types/CollectionGame";

export type CreateCollectionData = {
  gameId?: string;
  newGame?: NewGameInput;
  status: CollectionStatus;
  playCount: number;
  rating: number | null;
  note: string;
  photoDataUrl?: string;
};

export type UpdateCollectionData = {
  status: CollectionStatus;
  playCount: number;
  rating: number | null;
  note: string;
  photoDataUrl?: string;
  removePhoto?: boolean;
};

type CollectionWriteData = CreateCollectionData | UpdateCollectionData;

const statusToNumber: Record<CollectionStatus, number> = {
  "Not Played": 0,
  "In Progress": 1,
  Played: 2,
};

// Convert frontend form data to the backend DTO shape.
// Zet formuliergegevens om naar het formaat dat de backend verwacht.
function toRequestBody(data: CollectionWriteData) {
  return {
    ...("gameId" in data
      ? { gameId: data.gameId, newGame: data.newGame }
      : {}),
    status: statusToNumber[data.status],
    playCount: data.playCount,
    rating: data.rating,
    note: data.note,
    ...(data.photoDataUrl !== undefined
      ? { photoDataUrl: data.photoDataUrl }
      : {}),
    ...("removePhoto" in data ? { removePhoto: data.removePhoto } : {}),
  };
}

// Haal de collectie van het ingelogde lid op. Een zoekterm is optioneel.
export async function getAll(search?: string): Promise<CollectionRecord[]> {
  const query = search?.trim();
  const path = query
    ? `/api/collections?search=${encodeURIComponent(query)}`
    : "/api/collections";

  return request<CollectionRecord[]>(path);
}

// Stuur een nieuw collectie-item naar de backend.
export async function create(data: CreateCollectionData): Promise<CollectionRecord> {
  return request<CollectionRecord>("/api/collections", {
    method: "POST",
    body: JSON.stringify(toRequestBody(data)),
  });
}

// Stuur aangepaste gegevens van een collectie-item naar de backend.
export async function update(
  id: string,
  data: UpdateCollectionData,
): Promise<CollectionRecord> {
  return request<CollectionRecord>(`/api/collections/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(data)),
  });
}

// Verwijder een collectie-item via de backend.
export async function remove(id: string): Promise<void> {
  return request<void>(`/api/collections/${id}`, {
    method: "DELETE",
  });
}
