import { useEffect, useState } from "react";
import { request } from "../../api";
import type { Shelf } from "../../types/Shelf";
import { ShelfList } from "./ShelfList";
import { ShelfForm } from "./ShelfForm";
import type { ShelfVisibility } from "../../types/Shelf";
import "./ShelvesPage.css";

type ShelvesPageProps = {
  onSelectShelf?: (id: string) => void;
};

// Page component loading shelves data and rendering the header and list
export function ShelvesPage({ onSelectShelf }: ShelvesPageProps) {
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);

  // Load the signed-in member's shelves from the backend
  useEffect(() => {
    let ignore = false;

    async function loadShelves() {
      setLoading(true);
      setError(null);

      try {
        const records = await request<Shelf[]>("/api/shelves");

        if (!ignore) {
          setShelves(records);
        }
      } catch (err) {
        console.error(err);
        if (!ignore) {
          setError("Could not load your shelves. Please try again.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadShelves();

    // Mark current request as outdated when the component unmounts
    return () => {
      ignore = true;
    };
  }, []);

  // Create a new shelf and add it to the displayed list
  async function handleCreateShelf(shelf: {
    name: string;
    description: string;
    visibility: ShelfVisibility;
  }) {
    try {
      setCreating(true);
      setError(null);

      const createdShelf = await request<Shelf>("/api/shelves", {
        method: "POST",
        body: JSON.stringify({
          name: shelf.name,
          description: shelf.description,
          isPublic: shelf.visibility === "Public",
        }),
      });

      setShelves((currentShelves) => [...currentShelves, createdShelf]);
      setShowCreateForm(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create shelf."
      );
    } finally {
      setCreating(false);
    }
  }

  // Show a loading message while the shelves are being retrieved
  if (loading) {
    return (
      <main className="shelves-page">
        <p className="text-muted">Loading shelves…</p>
      </main>
    );
  }

  // Show an error if the shelves could not be loaded
  if (error && shelves.length === 0) {
    return (
      <main className="shelves-page">
        <p className="alert alert--error">{error}</p>
      </main>
    );
  }

  const allShelves = shelves;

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
          onSubmitShelf={handleCreateShelf}
        />
      )}

      {creating && <p role="status">Creating shelf...</p>}

      {!showCreateForm && (
        <ShelfList shelves={allShelves} onSelectShelf={onSelectShelf} />
      )}
    </main>
  );
}
