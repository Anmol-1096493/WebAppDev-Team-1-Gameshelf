
// Dit onderdeel toont één game uit je collectie als kaart.
import type { CollectionGame } from "../../types/CollectionGame";

type CollectionCardProps = {
  game: CollectionGame;
  onSelect?: (id: string) => void;
};

// De kaart toont de belangrijkste gegevens van één game.
export function CollectionCard({ game, onSelect }: CollectionCardProps) {
  return (
    <article
      className="collection-game-card"
      onClick={() => onSelect?.(game.id)}
      style={{ cursor: onSelect ? "pointer" : "default" }}
    >
      {/* Display the game's cover image. */}
      <div className="collection-game-image-wrapper">
        {game.image ? <img
          src={game.image}
          alt={`${game.title} board game`}
          className="collection-game-image"
        /> : <span className="text-muted">No photo available</span>}
      </div>

      <div className="collection-game-content">
        {/* Show the game title, edition and current collection status. */}
        <div className="collection-game-header">
          <div>
            <h2>{game.title}</h2>
            <p className="collection-game-edition">{game.edition}</p>
          </div>

          <span className="collection-status">{game.status}</span>
        </div>

        {/* Display additional information about the game. */}
        <div className="collection-game-meta">
          <span>
            <strong>Players:</strong> {game.minPlayers}–{game.maxPlayers}
          </span>
          <span>
            <strong>Playing time:</strong> {game.playingTimeMinutes} minutes
          </span>
          <span>
            <strong>Plays:</strong> {game.playCount}
          </span>
          <span>
            <strong>Rating:</strong>{" "}
            {game.rating !== null ? `${game.rating}/10` : "Not rated"}
          </span>
        </div>

        {/* Show the user's personal notes for this game. */}
        <div className="collection-game-notes">
          <strong>Notes:</strong>
          <p>{game.notes}</p>
        </div>
      </div>
    </article>
  );
}
