// Dit formulier wordt gebruikt om een shelf aan te maken of de naam, beschrijving en zichtbaarheid aan te passen.

import { useState } from "react";
import type { FormEvent } from "react";
import type { Shelf, ShelfVisibility } from "../../types/Shelf";
import "./ShelfForm.css";

type ShelfFormProps = {
  mode?: "create" | "edit";
  initialShelf?: Shelf;
  isSubmitting?: boolean;
  onSubmitShelf?: (shelf: {
    name: string;
    description: string;
    visibility: ShelfVisibility;
  }) => void;
};

// Toon het formulier en geef de ingevulde shelfgegevens door aan de pagina.
export function ShelfForm({
  mode = "create",
  initialShelf,
  isSubmitting = false,
  onSubmitShelf,
}: ShelfFormProps) {
  const [name, setName] = useState(initialShelf?.name ?? "");
  const [description, setDescription] = useState(
    initialShelf?.description ?? ""
  );
  const [visibility, setVisibility] = useState<ShelfVisibility>(
    initialShelf?.isPublic ? "Public" : "Private"
  );

  const isEditMode = mode === "edit";

  // Controleer de invoer en geef de shelfgegevens door aan de pagina.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    onSubmitShelf?.({ name, description, visibility });
  }

  return (
    <form className="shelf-form" onSubmit={handleSubmit}>
      <header className="shelf-form-header">
        <p className="shelf-form-eyebrow">
          {isEditMode ? "EDIT SHELF" : "CREATE SHELF"}
        </p>

        <h1>{isEditMode ? "Edit Shelf" : "Create Shelf"}</h1>

        <p>
          {isEditMode
            ? "Update the name, description, or visibility of your shelf."
            : "Create a shelf to organize games from your collection."}
        </p>
      </header>

      <div className="shelf-form-field">
        <label htmlFor="shelf-name">
          Shelf name <span aria-hidden="true">*</span>
        </label>

        <input
          id="shelf-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Enter a shelf name..."
          required
        />
      </div>

      <div className="shelf-form-field">
        <label htmlFor="shelf-description">Description</label>

        <textarea
          id="shelf-description"
          rows={5}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe this shelf..."
        />
      </div>

      <fieldset className="shelf-form-fieldset">
        <legend>
          Visibility <span aria-hidden="true">*</span>
        </legend>

        <label className="shelf-visibility-option">
          <input
            type="radio"
            name="shelf-visibility"
            value="Private"
            checked={visibility === "Private"}
            onChange={() => setVisibility("Private")}
          />

          <span>
            <strong>Private</strong>
            <small>Only you can view this shelf.</small>
          </span>
        </label>

        <label className="shelf-visibility-option">
          <input
            type="radio"
            name="shelf-visibility"
            value="Public"
            checked={visibility === "Public"}
            onChange={() => setVisibility("Public")}
          />

          <span>
            <strong>Public</strong>
            <small>Other members can view this shelf.</small>
          </span>
        </label>
      </fieldset>

      <div className="shelf-form-actions">
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "Saving..."
            : isEditMode
              ? "Save Changes"
              : "Create Shelf"}
        </button>
      </div>
    </form>
  );
}
