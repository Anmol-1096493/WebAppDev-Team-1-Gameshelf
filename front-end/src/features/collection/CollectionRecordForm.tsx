
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Game } from "../../api";
import type { CollectionGame } from "../../types/CollectionGame";
import type { CollectionFormInput, CollectionStatus } from "../../types/CollectionGame";
import "./CollectionRecordForm.css";

type CollectionRecordFormProps = {
  mode?: "add" | "edit";
  games: Game[];
  loadingGames: boolean;
  gameError: string | null;
  initialRecord?: CollectionGame;
  onSubmitRecord?: (record: CollectionFormInput) => void | Promise<void>;
};

export function CollectionRecordForm({
  mode = "add",
  games,
  loadingGames,
  gameError,
  initialRecord,
  onSubmitRecord,
}: CollectionRecordFormProps) {
  const [selectedGame, setSelectedGame] = useState("");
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

  const cataloguePhoto = games.find((game) => game.id === selectedGame)?.imageUrl;
  const currentPhoto = removePhoto ? cataloguePhoto : initialRecord?.image ?? cataloguePhoto;
  const preview = previewUrl ?? currentPhoto;

  const isEditMode = mode === "edit";

  // Fill the form with existing collection record data when editing.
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

  useEffect(() => {
    if (!photo) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function selectPhoto(file: File | undefined) {
    setPhotoError(null);
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setPhotoError("Choose a JPG, PNG or WebP photo of at most 2 MB.");
      if (fileInput.current) fileInput.current.value = "";
      setPhoto(null);
      return;
    }
    setPhoto(file);
    setRemovePhoto(false);
  }

  function useCataloguePhoto() {
    setPhoto(null);
    setRemovePhoto(Boolean(initialRecord?.hasCustomPhoto));
    setPhotoError(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function readPhoto(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the selected photo."));
      reader.readAsDataURL(file);
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || photoError) return;
    setSubmitting(true);
    try {
      const photoDataUrl = photo ? await readPhoto(photo) : undefined;
      await onSubmitRecord?.({
        gameId: selectedGame,
        status,
        playCount: Number(playCount) || 0,
        rating: rating ? Number(rating) : null,
        notes,
        photoDataUrl,
        removePhoto,
      });
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Could not save your photo.");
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

      <div className="collection-record-form-field">
        <label htmlFor="collection-game">
          Game <span aria-hidden="true">*</span>
        </label>

        <select
          id="collection-game"
          required
          value={selectedGame}
          onChange={(e) => setSelectedGame(e.target.value)}
          disabled={loadingGames || submitting || isEditMode}
        >
          <option value="" disabled>
            {loadingGames ? "Loading games..." : "Select a game"}
          </option>

          {games.map((game) => (
            <option key={game.id} value={game.id}>
              {game.title}
            </option>
          ))}
        </select>

        {gameError && <p className="alert alert--error">{gameError}</p>}
      </div>

      <div className="collection-record-form-field">
        <label htmlFor="collection-photo">Photo (optional)</label>
        {preview && <img className="collection-photo-preview" src={preview} alt="Selected game photo" />}
        <input id="collection-photo" ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp"
          disabled={submitting || loadingGames} onChange={(event) => selectPhoto(event.target.files?.[0])} />
        <p className="form-help">JPG, PNG or WebP, up to 2 MB. Your photo is used in your collection.</p>
        {(photo || photoError || (initialRecord?.hasCustomPhoto && !removePhoto)) && (
          <button type="button" className="button button--secondary collection-photo-reset"
            disabled={submitting} onClick={useCataloguePhoto}>Use catalogue photo</button>
        )}
        {photoError && <p className="alert alert--error" role="alert">{photoError}</p>}
      </div>

      <div className="collection-record-form-field">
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

      <div className="collection-record-form-field">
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

      <div className="collection-record-form-field">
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

      <div className="collection-record-form-field">
        <label htmlFor="collection-notes">Notes</label>

        <textarea
          id="collection-notes"
          rows={5}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Add any notes about this game..."
        />
      </div>

      <div className="collection-record-form-actions">
        <button type="submit" disabled={loadingGames || submitting || !!photoError}>
          {submitting ? "Saving…" : isEditMode ? "Save Changes" : "Add to Collection"}
        </button>
      </div>
    </form>
  );
}
