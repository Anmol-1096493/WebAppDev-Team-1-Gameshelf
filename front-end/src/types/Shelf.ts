// Structure for a shelf card and overview
export type Shelf = {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
  gameCount: number;
  isOwner: boolean;
};

// Visibility options for a shelf
export type ShelfVisibility = "Public" | "Private";
