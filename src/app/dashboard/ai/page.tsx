"use client";

import { PageHeader } from "@/components/page-header";
import { EventEmbeddingsPanel } from "@/components/event-embeddings-panel";

export default function AiPage() {
  return (
    <div>
      <PageHeader
        title="AI"
        description="Manage AI embeddings and vector search indexing."
      />
      <EventEmbeddingsPanel />
    </div>
  );
}
