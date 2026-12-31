// Dit is de overzichtspagina met aparte tabs voor je eigen shelves en openbare shelves van andere leden.
import { useState } from "react";
import { ShelfList } from "./ShelfList";
import { ShelfForm } from "./ShelfForm";
import { useShelves } from "./useShelves";
import "./ShelvesPage.css";

type ShelvesTab = "mine" | "community";

type ShelvesPageProps = {
  onSelectShelf?: (id: string) => void;
};

// Page component coordinating the shelves view and its presentation.
export function ShelvesPage({ onSelectShelf }: ShelvesPageProps) {
  const { shelves, loading, creating, error, createShelf } = useShelves();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [activeTab, setActiveTab] = useState<ShelvesTab>("mine");

  // Toon in de gekozen tab alleen eigen shelves of openbare shelves van andere leden.
  const visibleShelves = shelves.filter((shelf) =>
    activeTab === "mine"
      ? shelf.isOwner
      : shelf.isPublic && !shelf.isOwner
  );

  // Maak een shelf aan en sluit het formulier als opslaan gelukt is.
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
          <p className="shelves-page-eyebrow">GAMESHELF COMMUNITY</p>
          <h1>Shelves</h1>
          <p className="shelves-page-description">
            Manage your own shelves or discover public shelves from other members.
          </p>
        </div>

        {activeTab === "mine" && !showCreateForm && (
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

      <div className="shelves-tabs" role="tablist" aria-label="Shelf views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "mine"}
          className={activeTab === "mine" ? "shelves-tab shelves-tab--active" : "shelves-tab"}
          onClick={() => {
            setActiveTab("mine");
            setShowCreateForm(false);
          }}
        >
          My Shelves
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "community"}
          className={activeTab === "community" ? "shelves-tab shelves-tab--active" : "shelves-tab"}
          onClick={() => {
            setActiveTab("community");
            setShowCreateForm(false);
          }}
        >
          Community Shelves
        </button>
      </div>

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
        <>
          <div className="shelves-section-heading">
            <h2>{activeTab === "mine" ? "My Shelves" : "Public Shelves from Members"}</h2>
            <p className="text-muted">
              {activeTab === "mine"
                ? "Your private and public shelves."
                : "Explore public shelves shared by other members."}
            </p>
          </div>
          <ShelfList
            shelves={visibleShelves}
            onSelectShelf={onSelectShelf}
            emptyMessage={
              activeTab === "mine"
                ? "You have not created any shelves yet."
                : "No public shelves from other members are available yet."
            }
          />
        </>
      )}
    </main>
  );
}
