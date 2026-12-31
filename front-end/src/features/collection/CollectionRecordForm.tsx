// Dit formulier wordt gebruikt om een game aan je collectie toe te voegen of bestaande gegevens aan te passen.
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Game } from "../../api";
import type { CollectionGame } from "../../types/CollectionGame";
import type {
  CollectionFormInput,
  CollectionStatus,
  NewGameInput,
} from "../../types/CollectionGame";
import { NewGameFields } from "./NewGameFields";
import "./CollectionRecordForm.css";

type CollectionRecordFormProps = {
  mode?: "add" | "edit";
  games: Game[];
  loadingGames: boolean;
  gameError: string | null;
  initialRecord?: CollectionGame;
  onSubmitRecord?: (record: CollectionFormInput) => void | Promise<void>;
};

// Beheer de invoervelden en validatie voor het toevoegen of aanpassen van een collectie-item.
export function CollectionRecordForm({
  mode = "add",
  games,
  loadingGames,
  gameError,
  initialRecord,
  onSubmitRecord,
}: CollectionRecordFormProps) {
  const [selectedGame, setSelectedGame] = useState("");
  const [addingNewGame, setAddingNewGame] = useState(mode === "add");
  const [gameSearch, setGameSearch] = useState("");
  const [newGame, setNewGame] = useState<NewGameInput>({
    title: "",
    publisher: "",
    releaseYear: new Date().getFullYear(),
    category: "",
    minPlayers: 2,
    maxPlayers: 4,
    playingTimeMinutes: 30,
    language: "English",
    edition: "Standard edition",
  });
  const [status, setStatus] = useState<CollectionStatus>("Not Played");
  const [playCount, setPlayCount] = useState("0");
  const [rating, setRating] = useState("");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const selectedEdition = games.find((game) => game.id === selectedGame);
  const cataloguePhoto = addingNewGame ? undefined : selectedEdition?.imageUrl;

  const matchingGames = games.filter((game) =>
    `${game.title} ${game.publisher} ${game.edition} ${game.language} ${game.releaseYear}`
      .toLowerCase()
      .includes(gameSearch.trim().toLowerCase())
  );

  const currentPhoto = removePhoto
    ? cataloguePhoto
    : initialRecord?.image ?? cataloguePhoto;

  const preview = previewUrl ?? currentPhoto;
  const isEditMode = mode === "edit";

  // Vul het formulier met de bestaande gegevens wanneer een collectie-item wordt aangepast.
  useEffect(() => {
    if (initialRecord) {
      setSelectedGame(initialRecord.gameId);
      setStatus(initialRecord.status);
      setPlayCount(String(initialRecord.playCount));
      setRating(
        initialRecord.rating !== null
          ? String(initialRecord.rating)
          : ""
      );
      setNotes(initialRecord.notes);
    }
  }, [initialRecord]);

  // Maak een tijdelijke voorbeeldweergave van de gekozen foto en ruim die daarna weer op.
  useEffect(() => {
    if (!photo) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(photo);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [photo]);

  // Controleer het bestandstype en de grootte van de gekozen foto.
  function selectPhoto(file: File | undefined) {
    setPhotoError(null);

    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      setPhotoError("Choose a JPG, PNG or WebP photo of at most 2 MB.");

      if (fileInput.current) {
        fileInput.current.value = "";
      }

      setPhoto(null);
      return;
    }

    setPhoto(file);
    setRemovePhoto(false);
  }

  // Gebruik weer de standaardafbeelding uit de catalogus.
  function useCataloguePhoto() {
    setPhoto(null);
    setRemovePhoto(Boolean(initialRecord?.hasCustomPhoto));
    setPhotoError(null);

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  }

  // Lees de foto zodat deze als gegevens naar de backend gestuurd kan worden.
  function readPhoto(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () =>
        reject(new Error("Could not read the selected photo."));

      reader.readAsDataURL(file);
    });
  }

  // Controleer de invoer en stuur de nieuwe of aangepaste gegevens door.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      submitting ||
      photoError ||
      (!addingNewGame && !selectedGame)
    ) {
      return;
    }

    setSubmitting(true);

    try {
      const photoDataUrl = photo ? await readPhoto(photo) : undefined;

      await onSubmitRecord?.({
        gameId: addingNewGame ? "" : selectedGame,
        newGame: addingNewGame ? newGame : undefined,
        status,
        playCount: Number(playCount) || 0,
        rating: rating ? Number(rating) : null,
        notes,
        photoDataUrl,
        removePhoto,
      });
    } catch (error) {
      setPhotoError(
        error instanceof Error
          ? error.message
          : "Could not save your photo."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="collection-record-form" onSubmit={handleSubmit}>
      <header className="collection-record-form-header">
        <p className="collection-record-form-eyebrow">
          {isEditMode ? "EDIT COLLECTION" : "ADD TO COLLECTION"}
        </p>

        <h1>
          {isEditMode ? "Edit Collection Record" : "Add Game to Collection"}
        </h1>

        <p>
          {isEditMode
            ? "Update the details for this game in your collection."
            : "Add a game to your personal collection and record your play details."}
        </p>
      </header>

      {isEditMode ? (
        <div className="collection-record-form-field">
          <span className="form-label">Game</span>
          <p className="collection-selected-game">
            {initialRecord?.title} · {initialRecord?.edition}
          </p>
        </div>
      ) : (
        <>
          {addingNewGame ? (
            <NewGameFields
              game={newGame}
              onChange={setNewGame}
              disabled={submitting}
            />
          ) : (
            <div className="collection-record-form-field">
              <label htmlFor="collection-game-search">
                Find a game in the catalogue
              </label>

              <input
                id="collection-game-search"
                type="search"
                value={gameSearch}
                disabled={submitting || loadingGames}
                placeholder="Search by title or edition…"
                onChange={(event) => {
                  setGameSearch(event.target.value);
                  setSelectedGame("");
                }}
              />

              {loadingGames && (
                <p className="text-muted" role="status">
                  Loading games…
                </p>
              )}

              {!loadingGames && matchingGames.length === 0 && (
                <p className="text-muted">No games found.</p>
              )}

              <ul className="collection-game-results">
                {matchingGames.slice(0, 6).map((game) => (
                  <li key={game.id}>
                    <button
                      type="button"
                      className="collection-game-result"
                      aria-pressed={selectedGame === game.id}
                      disabled={submitting}
                      onClick={() => setSelectedGame(game.id)}
                    >
                      <strong>{game.title}</strong>
                      <span>
                        {game.edition} · {game.language} · {game.releaseYear}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              {!loadingGames && matchingGames.length > 0 && !selectedGame && (
                <p className="form-help" role="status">
                  Select a game from the results to continue.
                </p>
              )}

              {matchingGames.length > 6 && (
                <p className="form-help">
                  Search to narrow down more results.
                </p>
              )}
            </div>
          )}

          <div className="collection-existing-game-action">
            <button
              type="button"
              className="button button--secondary collection-new-game-toggle"
              disabled={submitting}
              aria-expanded={!addingNewGame}
              onClick={() => setAddingNewGame((value) => !value)}
            >
              {addingNewGame
                ? "Find an existing game instead"
                : "Add a new game instead"}
            </button>
          </div>
        </>
      )}

      {gameError && (
        <p className="alert alert--error" role="alert">
          {gameError}
        </p>
      )}

      <div className="collection-record-form-fields">
        <div className="collection-record-form-field">
          <label htmlFor="collection-photo">Photo (optional)</label>

          {preview && (
            <img
              className="collection-photo-preview"
              src={preview}
              alt="Selected game photo"
            />
          )}

          <input
            id="collection-photo"
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={submitting || (loadingGames && !addingNewGame)}
            onChange={(event) =>
              selectPhoto(event.target.files?.[0])
            }
          />

          <p className="form-help">
            JPG, PNG or WebP, up to 2 MB. Your photo is used in your collection.
          </p>

          {(photo ||
            photoError ||
            (initialRecord?.hasCustomPhoto && !removePhoto)) && (
            <button
              type="button"
              className="button button--secondary collection-photo-reset"
              disabled={submitting}
              onClick={useCataloguePhoto}
            >
              {addingNewGame
                ? "Remove selected photo"
                : "Use catalogue photo"}
            </button>
          )}

          {photoError && (
            <p className="alert alert--error" role="alert">
              {photoError}
            </p>
          )}
        </div>

        <div className="collection-record-form-field collection-record-form-field--small">
          <label htmlFor="collection-status">
            Status <span aria-hidden="true">*</span>
          </label>

          <select
            id="collection-status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as CollectionStatus)
            }
            required
          >
            <option value="Not Played">Not Played</option>
            <option value="In Progress">In Progress</option>
            <option value="Played">Played</option>
          </select>
        </div>

        <div className="collection-record-form-field collection-record-form-field--small">
          <label htmlFor="collection-play-count">
            Play count <span aria-hidden="true">*</span>
          </label>

          <input
            id="collection-play-count"
            type="number"
            min="0"
            value={playCount}
            onChange={(event) => setPlayCount(event.target.value)}
            required
          />
        </div>

        <div className="collection-record-form-field collection-record-form-field--small">
          <label htmlFor="collection-rating">Rating</label>

          <input
            id="collection-rating"
            type="number"
            min="1"
            max="10"
            value={rating}
            onChange={(event) => setRating(event.target.value)}
            placeholder="1–10"
          />
        </div>

        <div className="collection-record-form-field collection-record-form-field--full">
          <label htmlFor="collection-notes">Notes</label>

          <textarea
            id="collection-notes"
            rows={5}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Add any notes about this game..."
          />
        </div>
      </div>

      <div className="collection-record-form-actions">
        <button
          type="submit"
          disabled={
            submitting ||
            !!photoError ||
            (!addingNewGame && (loadingGames || !selectedGame))
          }
        >
          {submitting
            ? "Saving…"
            : isEditMode
              ? "Save Changes"
              : "Add to Collection"}
        </button>
      </div>
    </form>
  );
}
