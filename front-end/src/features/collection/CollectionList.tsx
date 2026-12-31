
// Dit onderdeel toont de collectie als een lijst met gamekaarten.
import type { CollectionGame } from "../../types/CollectionGame";
import { CollectionCard } from "./CollectionCard";

type CollectionListProps = {
  games: CollectionGame[];
  onSelectGame?: (id: string) => void;
};

// Zet de games in een raster en toont een bericht als er geen resultaten zijn.
export function CollectionList({ games, onSelectGame }: CollectionListProps) {
  // Show a message when there are no games to display.
  if (games.length === 0) {
    return (
      <div className="collection-no-results">
        <h2>No games found</h2>
        <p>Try a different search term or change the selected status filter.</p>
      </div>
    );
  }

  return (
    <section
      className="collection-game-list"
      aria-label="Games in your collection"
    >
      {/* map() creates a CollectionCard for every game in the collection. */}
      {games.map((game) => (
        <CollectionCard
          key={game.id}
          game={game}
          onSelect={onSelectGame}
        />
      ))}
    </section>
  );
}
