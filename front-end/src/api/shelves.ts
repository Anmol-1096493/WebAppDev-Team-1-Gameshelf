// Dit bestand verstuurt verzoeken voor shelves naar de backend.
import { request } from "./http";
import type { Shelf, ShelfVisibility } from "../types/Shelf";

export type ShelfData = {
  name: string;
  description: string;
  visibility: ShelfVisibility;
};

export type ShelfGame = {
  collectionRecordId: string;
  gameId: string;
  gameTitle: string;
  playCount: number;
  rating: number | null;
  note: string;
};

// Zet de shelfgegevens om naar het formaat dat de backend verwacht.
function toRequestBody(data: ShelfData) {
  return {
    name: data.name,
    description: data.description,
    isPublic: data.visibility === "Public",
  };
}

// Haal je eigen shelves en de openbare shelves van andere leden op.
export async function getAll(): Promise<Shelf[]> {
  return request<Shelf[]>("/api/shelves");
}

// Maak via de backend een nieuwe shelf aan.
export async function create(data: ShelfData): Promise<Shelf> {
  return request<Shelf>("/api/shelves", {
    method: "POST",
    body: JSON.stringify(toRequestBody(data)),
  });
}

// Sla wijzigingen van een shelf op via de backend.
export async function update(id: string, data: ShelfData): Promise<Shelf> {
  return request<Shelf>(`/api/shelves/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(data)),
  });
}

// Verwijder een shelf via de backend.
export async function remove(id: string): Promise<void> {
  return request<void>(`/api/shelves/${id}`, {
    method: "DELETE",
  });
}

// Haal de games op die op een bepaalde shelf staan.
export async function getGames(shelfId: string): Promise<ShelfGame[]> {
  return request<ShelfGame[]>(`/api/shelves/${shelfId}/games`);
}

// Voeg een game uit je collectie toe aan een shelf.
export async function addGame(
  shelfId: string,
  collectionRecordId: string,
): Promise<void> {
  return request<void>(`/api/shelves/${shelfId}/games`, {
    method: "POST",
    body: JSON.stringify({ collectionRecordId }),
  });
}

// Haal een game van een shelf af zonder deze uit je collectie te verwijderen.
export async function removeGame(
  shelfId: string,
  collectionRecordId: string,
): Promise<void> {
  return request<void>(
    `/api/shelves/${shelfId}/games/${collectionRecordId}`,
    { method: "DELETE" },
  );
}
