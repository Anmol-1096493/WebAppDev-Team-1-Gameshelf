// Deze hook haalt de shelves op en regelt het aanmaken van een nieuwe shelf.
import { useEffect, useState } from "react";
import * as shelvesApi from "../../api/shelves";
import type { Shelf, ShelfVisibility } from "../../types/Shelf";

// Beheer de lijst met shelves en de status voor het aanmaken ervan.
export function useShelves() {
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Haal de shelves één keer op wanneer de overzichtspagina wordt geopend.
  useEffect(() => {
    let ignore = false;

    // Haal de shelves van de backend op en verwerk eventuele foutmeldingen.
    async function loadShelves() {
      setLoading(true);
      setError(null);

      try {
        const records = await shelvesApi.getAll();
        if (!ignore) setShelves(records);
      } catch (err) {
        console.error(err);
        if (!ignore) setError("Could not load your shelves. Please try again.");
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadShelves();
    return () => {
      ignore = true;
    };
  }, []);

  // Maak een nieuwe shelf aan en voeg het resultaat toe aan de lijst op de pagina.
  async function createShelf(shelf: {
    name: string;
    description: string;
    visibility: ShelfVisibility;
  }) {
    if (creating) return;

    try {
      setCreating(true);
      setError(null);

      const createdShelf = await shelvesApi.create(shelf);

      setShelves((currentShelves) => [...currentShelves, createdShelf]);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create shelf.");
      return false;
    } finally {
      setCreating(false);
    }
  }

  return { shelves, loading, creating, error, createShelf };
}
