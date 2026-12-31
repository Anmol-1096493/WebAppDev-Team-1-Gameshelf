// Dit onderdeel toont één shelf met de naam, zichtbaarheid en het aantal games.
import type { Shelf } from "../../types/Shelf";

type ShelfCardProps = {
  shelf: Shelf;
  onSelect?: (id: string) => void;
};

// Card component showing a single shelf and its visibility
export function ShelfCard({ shelf, onSelect }: ShelfCardProps) {
  const visibility = shelf.isPublic ? "Public" : "Private";

  return (
    <article
      className={`shelf-card ${
        shelf.isPublic ? "is-public" : "is-private"
      }`}
    >
      <div className="shelf-card-content">
        <div className="shelf-card-header">
          <h2>{shelf.name}</h2>
          <span className="shelf-visibility">{visibility}</span>
        </div>

        <p>{shelf.description}</p>

        <span className="shelf-game-count">{shelf.gameCount} games</span>
      </div>

      <a
        href="/shelf-detail"
        className="shelf-view-button"
        onClick={(e) => {
          if (onSelect) {
            e.preventDefault();
            onSelect(shelf.id);
          }
        }}
      >
        View Shelf
      </a>
    </article>
  );
}