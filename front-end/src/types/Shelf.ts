// Hier staat welke gegevens een shelf heeft, inclusief of die openbaar is en van jou is.
// Structure for a shelf card and overview
export type Shelf = {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
  gameCount: number;
  // True als deze shelf van de ingelogde gebruiker is.
  isOwner: boolean;
};

// Visibility options for a shelf
export type ShelfVisibility = "Public" | "Private";
