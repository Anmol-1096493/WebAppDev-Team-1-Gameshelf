// Dit onderdeel toont een lijst met shelves of een bericht als de lijst leeg is.
import type { Shelf } from "../../types/Shelf";
import { ShelfCard } from "./ShelfCard";

type ShelfListProps = {
  shelves: Shelf[];
  onSelectShelf?: (id: string) => void;
  emptyMessage?: string;
};

// Zet iedere shelf om in een kaart en toont een bericht als de lijst leeg is.
export function ShelfList({
  shelves,
  onSelectShelf,
  emptyMessage = "No shelves created yet.",
}: ShelfListProps) {
  if (shelves.length === 0) {
    return <p className="text-muted">{emptyMessage}</p>;
  }

  return (
    <section className="shelves-list" aria-label="Available shelves">
      {shelves.map((shelf) => (
        <ShelfCard
          key={shelf.id}
          shelf={shelf}
          onSelect={onSelectShelf}
        />
      ))}
    </section>
  );
}
