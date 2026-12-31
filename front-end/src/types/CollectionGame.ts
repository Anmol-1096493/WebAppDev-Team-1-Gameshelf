// Hier staan de types voor games, spelstatussen en de gegevens van het collectieformulier.
// Shared game statuses to prevent typos across components
export type CollectionStatus = "Not Played" | "In Progress" | "Played";

// The core game data structure used in collection overviews and cards
export type CollectionGame = {
  id: string;
  gameId: string;
  title: string;
  image: string;
  hasCustomPhoto: boolean;
  edition: string;
  minPlayers: number;
  maxPlayers: number;
  playingTimeMinutes: number;
  status: CollectionStatus;
  playCount: number;
  rating: number | null;
  notes: string;
};

// Additional fields required only when viewing a game's detail screen
export type CollectionGameDetail = CollectionGame & {
  owner: string;
  players: string;
  time: string;
};
export type CollectionFormInput = {
  gameId: string;
  newGame?: NewGameInput;
  status: CollectionStatus;
  playCount: number;
  rating: number | null;
  notes: string;
  photoDataUrl?: string;
  removePhoto?: boolean;
};

export type NewGameInput = {
  title: string;
  publisher: string;
  releaseYear: number;
  category: string;
  minPlayers: number;
  maxPlayers: number;
  playingTimeMinutes: number;
  language: string;
  edition: string;
};
