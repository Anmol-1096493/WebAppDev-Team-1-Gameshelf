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

function toRequestBody(data: ShelfData) {
  return {
    name: data.name,
    description: data.description,
    isPublic: data.visibility === "Public",
  };
}

export async function getAll(): Promise<Shelf[]> {
  return request<Shelf[]>("/api/shelves");
}

export async function create(data: ShelfData): Promise<Shelf> {
  return request<Shelf>("/api/shelves", {
    method: "POST",
    body: JSON.stringify(toRequestBody(data)),
  });
}

export async function update(id: string, data: ShelfData): Promise<Shelf> {
  return request<Shelf>(`/api/shelves/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(data)),
  });
}

export async function remove(id: string): Promise<void> {
  return request<void>(`/api/shelves/${id}`, {
    method: "DELETE",
  });
}

export async function getGames(shelfId: string): Promise<ShelfGame[]> {
  return request<ShelfGame[]>(`/api/shelves/${shelfId}/games`);
}

export async function addGame(
  shelfId: string,
  collectionRecordId: string,
): Promise<void> {
  return request<void>(`/api/shelves/${shelfId}/games`, {
    method: "POST",
    body: JSON.stringify({ collectionRecordId }),
  });
}

export async function removeGame(
  shelfId: string,
  collectionRecordId: string,
): Promise<void> {
  return request<void>(
    `/api/shelves/${shelfId}/games/${collectionRecordId}`,
    { method: "DELETE" },
  );
}
