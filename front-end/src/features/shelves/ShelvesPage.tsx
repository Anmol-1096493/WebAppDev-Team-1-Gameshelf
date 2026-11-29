import { useEffect, useState } from "react";
import { request } from "../../api";
import type { Shelf } from "../../types/Shelf";
import { ShelfList } from "./ShelfList";
import "./ShelvesPage.css";

type ShelvesPageProps = {
  onSelectShelf?: (id: string) => void;
};

// Page component loading shelves data and rendering the header and list
export function ShelvesPage({ onSelectShelf }: ShelvesPageProps) {
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (loading) {
    return (
      <main className="shelves-page">
        <p className="text-muted">Loading shelves…</p>
      </main>
    );
  }

  if (error) {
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

        <a href="/shelf" className="shelves-create-button">
          Create Shelf
        </a>
      </header>

      <ShelfList shelves={allShelves} onSelectShelf={onSelectShelf} />
    </main>
  );
}