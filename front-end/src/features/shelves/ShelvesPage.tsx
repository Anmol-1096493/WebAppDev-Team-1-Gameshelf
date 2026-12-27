import { useState } from "react";
import type { Shelf } from "../../types/Shelf";
import { ShelfList } from "./ShelfList";
import { ShelfForm } from "./ShelfForm";
import { useShelves } from "./useShelves";
import "./ShelvesPage.css";

type ShelvesPageProps = {
  onSelectShelf?: (id: string) => void;
};

// Page component coordinating the shelves view and its presentation.
export function ShelvesPage({ onSelectShelf }: ShelvesPageProps) {
  const { shelves, loading, creating, error, createShelf } = useShelves();
  const [showCreateForm, setShowCreateForm] = useState(false);

  async function handleCreateShelf(shelf: {
    name: string;
    description: string;
    visibility: "Public" | "Private";
  }) {
    const created = await createShelf(shelf);
    if (created) setShowCreateForm(false);
  }

  if (loading) {
    return (
      <main className="shelves-page">
        <p className="text-muted">Loading shelves…</p>
      </main>
    );
  }

  if (error && shelves.length === 0) {
    return (
      <main className="shelves-page">
        <p className="alert alert--error">{error}</p>
      </main>
    );
  }

  return (
    <main className="shelves-page">
      <header className="shelves-page-header">
        <div>
          <p className="shelves-page-eyebrow">MY SHELVES</p>
          <h1>Shelves</h1>
          <p className="shelves-page-description">
            Organize games from your collection into personal shelves.
          </p>
        </div>

        {!showCreateForm && (
          <button
            type="button"
            className="shelves-create-button"
            onClick={() => setShowCreateForm(true)}
            disabled={creating}
          >
            Create Shelf
          </button>
        )}
      </header>

      {showCreateForm && (
        <div className="shelves-form-actions">
          <button
            type="button"
            className="shelves-create-button"
            onClick={() => setShowCreateForm(false)}
            disabled={creating}
          >
            Cancel
          </button>
        </div>
      )}

      {error && <p className="alert alert--error">{error}</p>}

      {showCreateForm && (
        <ShelfForm
          mode="create"
          isSubmitting={creating}
          onSubmitShelf={handleCreateShelf}
        />
      )}

      {creating && <p role="status">Creating shelf...</p>}

      {!showCreateForm && (
        <ShelfList shelves={shelves} onSelectShelf={onSelectShelf} />
      )}
    </main>
  );
}
