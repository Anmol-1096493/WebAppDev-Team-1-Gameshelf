// Deze pagina toont het formulier waarmee je een game aan je collectie toevoegt.
import type { CollectionFormInput } from "../../types/CollectionGame";
import { CollectionRecordForm } from "./CollectionRecordForm";
import { useCollectionRecord } from "./useCollectionRecord";

type CollectionRecordPageProps = {
  onCreated: () => void;
};

// The hook owns catalogue loading and record creation; this page composes the form.
export function CollectionRecordPage({
  onCreated,
}: CollectionRecordPageProps) {
  const {
    games,
    loadingGames,
    error,
    createRecord,
  } = useCollectionRecord();

  // Sla het nieuwe collectie-item op en meld aan de overzichtspagina dat dit gelukt is.
  async function handleSubmitRecord(record: CollectionFormInput) {
    const created = await createRecord(record);
    if (created) onCreated();
  }

  return (
    <main className="collection-detail-page">
      <a href="/collections" className="collection-detail-back-link">
        Back to My Collection
      </a>

      <CollectionRecordForm
        games={games}
        loadingGames={loadingGames}
        gameError={error}
        onSubmitRecord={handleSubmitRecord}
      />
    </main>
  );
}
