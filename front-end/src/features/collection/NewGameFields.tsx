// Dit onderdeel toont de invoervelden voor een game die nog niet in de catalogus staat.
import type { NewGameInput } from "../../types/CollectionGame";

type NewGameFieldsProps = {
  game: NewGameInput;
  onChange: (game: NewGameInput) => void;
  disabled: boolean;
};

// Toon de invoervelden en geef wijzigingen door aan het hoofdformulier.
export function NewGameFields({ game, onChange, disabled }: NewGameFieldsProps) {
  return (
    <fieldset className="collection-new-game" disabled={disabled}>
      <legend>New game details</legend>
      <p className="form-help">This edition will also be available in the shared game catalogue. If it already exists, its existing details will be used.</p>
      <div className="collection-record-form-field collection-new-game-title">
        <label htmlFor="new-game-title">Title</label>
        <input id="new-game-title" required maxLength={150} value={game.title}
          onChange={(event) => onChange({ ...game, title: event.target.value })} />
      </div>
      <div className="collection-record-form-field">
        <label htmlFor="new-game-publisher">Publisher</label>
        <input id="new-game-publisher" required maxLength={100} value={game.publisher}
          onChange={(event) => onChange({ ...game, publisher: event.target.value })} />
      </div>
      <div className="collection-record-form-field">
        <label htmlFor="new-game-year">Release year</label>
        <input id="new-game-year" type="number" required min={1} max={9999} value={game.releaseYear || ""}
          onChange={(event) => onChange({ ...game, releaseYear: Number(event.target.value) })} />
      </div>
      <div className="collection-record-form-field">
        <label htmlFor="new-game-category">Category</label>
        <input id="new-game-category" required maxLength={80} value={game.category}
          placeholder="e.g. Strategy" onChange={(event) => onChange({ ...game, category: event.target.value })} />
      </div>
      <div className="collection-record-form-field">
        <label htmlFor="new-game-language">Language</label>
        <input id="new-game-language" required maxLength={50} value={game.language}
          onChange={(event) => onChange({ ...game, language: event.target.value })} />
      </div>
      <div className="collection-record-form-field collection-new-game-title">
        <label htmlFor="new-game-edition">Edition</label>
        <input id="new-game-edition" required maxLength={100} value={game.edition}
          onChange={(event) => onChange({ ...game, edition: event.target.value })} />
      </div>
      <div className="collection-record-form-field">
        <label htmlFor="new-game-min-players">Minimum players</label>
        <input id="new-game-min-players" type="number" required min={1} value={game.minPlayers || ""}
          onChange={(event) => onChange({ ...game, minPlayers: Number(event.target.value) })} />
      </div>
      <div className="collection-record-form-field">
        <label htmlFor="new-game-max-players">Maximum players</label>
        <input id="new-game-max-players" type="number" required min={Math.max(1, game.minPlayers)} value={game.maxPlayers || ""}
          onChange={(event) => onChange({ ...game, maxPlayers: Number(event.target.value) })} />
      </div>
      <div className="collection-record-form-field collection-new-game-title">
        <label htmlFor="new-game-playing-time">Playing time (minutes)</label>
        <input id="new-game-playing-time" type="number" required min={1} value={game.playingTimeMinutes || ""}
          onChange={(event) => onChange({ ...game, playingTimeMinutes: Number(event.target.value) })} />
      </div>
    </fieldset>
  );
}
