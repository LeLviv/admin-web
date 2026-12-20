"use client";

import * as React from "react";
import { AlertTriangle, RefreshCw, Sparkles } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import type {
  EmbeddingRegenerateResponse,
  EmbeddingStatusResponse,
} from "@/lib/types";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function EventEmbeddingsPanel() {
  const { notify } = useToast();
  const [status, setStatus] = React.useState<EmbeddingStatusResponse | null>(
    null
  );
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [regenOpen, setRegenOpen] = React.useState(false);
  const [batchSize, setBatchSize] = React.useState("25");
  const [delayMs, setDelayMs] = React.useState("500");
  const [onlyOutdated, setOnlyOutdated] = React.useState(true);
  const [confirmFullRegenOpen, setConfirmFullRegenOpen] = React.useState(false);
  const [regenerating, setRegenerating] = React.useState(false);
  const [lastResult, setLastResult] =
    React.useState<EmbeddingRegenerateResponse | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);

  const loadStatus = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<EmbeddingStatusResponse>(
        "api/admin/events/embeddings/status"
      );
      setStatus(data);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Failed to load embeddings status.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    apiFetch<EmbeddingStatusResponse>("api/admin/events/embeddings/status")
      .then((data) => {
        if (!active) return;
        setStatus(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to load embeddings status."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function executeRegenerate(parsedBatchSize: number, parsedDelayMs: number) {
    setRegenerating(true);
    try {
      const params = new URLSearchParams({
        batchSize: String(parsedBatchSize),
        delayMs: String(parsedDelayMs),
        onlyOutdated: String(onlyOutdated),
      });
      const result = await apiFetch<EmbeddingRegenerateResponse>(
        `api/admin/events/embeddings/regenerate?${params.toString()}`,
        { method: "POST" }
      );
      setLastResult(result);
      setConfirmFullRegenOpen(false);
      setRegenOpen(false);
      notify({
        title: "Embeddings regenerated",
        description: `Updated ${result.updated} of ${result.total} events${
          result.failed > 0 ? ` (${result.failed} failed)` : ""
        }.`,
        tone: result.failed > 0 ? "error" : "success",
      });
      await loadStatus();
    } catch (err) {
      setConfirmFullRegenOpen(false);
      setFormError(
        err instanceof ApiError ? err.message : "Failed to regenerate embeddings."
      );
    } finally {
      setRegenerating(false);
    }
  }

  async function handleRegenerate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsedBatchSize = Number(batchSize);
    const parsedDelayMs = Number(delayMs);

    if (
      !Number.isInteger(parsedBatchSize) ||
      parsedBatchSize < 1 ||
      parsedBatchSize > 100
    ) {
      setFormError("Batch size must be an integer between 1 and 100.");
      return;
    }

    if (
      !Number.isInteger(parsedDelayMs) ||
      parsedDelayMs < 0 ||
      parsedDelayMs > 10000
    ) {
      setFormError("Delay (ms) must be an integer between 0 and 10000.");
      return;
    }

    if (!onlyOutdated) {
      setConfirmFullRegenOpen(true);
      return;
    }

    await executeRegenerate(parsedBatchSize, parsedDelayMs);
  }

  const modelEntries = status ? Object.entries(status.byModel) : [];
  const otherModelEntries = status
    ? modelEntries.filter(([modelName]) => modelName !== status.model)
    : [];
  const hasOutdatedOrMissing = status
    ? status.withoutEmbedding > 0 || otherModelEntries.length > 0
    : false;
  const allMatchActiveModel = status
    ? status.totalEvents > 0 && !hasOutdatedOrMissing
    : false;

  return (
    <>
      <Card className="mb-4">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <span>Event Embeddings</span>
              {status ? (
                <Badge tone={hasOutdatedOrMissing ? "warning" : "success"}>
                  {hasOutdatedOrMissing ? "Needs sync" : "Up to date"}
                </Badge>
              ) : null}
            </CardTitle>
            <CardDescription>
              Vector search index status and batched regeneration.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={loadStatus}
              disabled={loading || regenerating}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setFormError(null);
                setOnlyOutdated(true);
                setRegenOpen(true);
              }}
              disabled={regenerating}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Regenerate</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {loading && !status ? (
            <p className="text-xs text-text-muted">
              Loading embedding status...
            </p>
          ) : error ? (
            <p className="text-xs text-danger">{error}</p>
          ) : status ? (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-md border border-border bg-surface-muted/40 px-3 py-2">
                  <p className="text-[11px] text-text-muted">Active Provider</p>
                  <p className="mt-0.5 text-sm font-medium text-text">
                    {status.provider}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-surface-muted/40 px-3 py-2">
                  <p className="text-[11px] text-text-muted">Active Model</p>
                  <p
                    className="mt-0.5 truncate text-sm font-medium text-text"
                    title={status.model}
                  >
                    {status.model}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-surface-muted/40 px-3 py-2">
                  <p className="text-[11px] text-text-muted">Dimensions</p>
                  <p className="mt-0.5 text-sm font-medium text-text">
                    {status.dimensions}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-surface-muted/40 px-3 py-2">
                  <p className="text-[11px] text-text-muted">Coverage</p>
                  <p className="mt-0.5 text-sm font-medium text-text">
                    {status.withEmbedding} / {status.totalEvents}
                    {status.withoutEmbedding > 0 ? (
                      <span className="ml-1.5 text-xs font-normal text-warning">
                        ({status.withoutEmbedding} missing)
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>

              {modelEntries.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-text-muted">Indexed by model:</span>
                  {modelEntries.map(([modelName, count]) => (
                    <Badge
                      key={modelName}
                      tone={modelName === status.model ? "info" : "warning"}
                    >
                      {modelName}: {count}
                    </Badge>
                  ))}
                </div>
              ) : null}

              {lastResult ? (
                <p className="text-xs text-text-muted">
                  Last run: {lastResult.updated}/{lastResult.total} updated
                  {lastResult.failed > 0
                    ? `, ${lastResult.failed} failed`
                    : ""}
                  .
                </p>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Dialog
        open={regenOpen}
        onOpenChange={(open) => {
          if (!regenerating) setRegenOpen(open);
        }}
      >
        <DialogContent
          title="Regenerate Event Embeddings"
          description="Recompute event embeddings in batches using the active embedding provider."
        >
          <form
            id="regenerate-embeddings-form"
            onSubmit={handleRegenerate}
            className="space-y-4"
          >
            {status ? (
              <div className="space-y-2">
                <div className="rounded-md border border-border bg-surface-muted/40 px-3 py-2 text-xs">
                  <p className="font-medium text-text">
                    Target model: {status.model}{" "}
                    <span className="font-normal text-text-muted">
                      ({status.provider}, {status.dimensions}d)
                    </span>
                  </p>
                  {otherModelEntries.length > 0 ? (
                    <p className="mt-1 text-warning">
                      Model mismatch detected: existing embeddings use{" "}
                      {otherModelEntries
                        .map(([m, count]) => `${m} (${count})`)
                        .join(", ")}
                      . Regenerating will replace them with {status.model}.
                    </p>
                  ) : null}
                  {allMatchActiveModel ? (
                    <p className="mt-1 text-text-muted">
                      All {status.totalEvents} events already use the active
                      model ({status.model}).
                      {onlyOutdated
                        ? " With 'Only outdated' enabled, 0 events will be updated."
                        : " Unchecking 'Only outdated' will recompute all of them."}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-warning">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-medium">
                      Regeneration may take time and overwrite existing vectors
                    </p>
                    <p className="mt-0.5 text-warning/90">
                      This request runs in batches on the server (
                      {onlyOutdated
                        ? "only missing or outdated events"
                        : `all ${status.totalEvents} events`}
                      ). Verify that the active backend provider (
                      {status.provider}) and model ({status.model}) are the ones
                      you intend to index with before starting.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="embed-batch-size">Batch size (1–100)</Label>
                <Input
                  id="embed-batch-size"
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  value={batchSize}
                  onChange={(e) => setBatchSize(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="embed-delay-ms">Delay between batches (ms)</Label>
                <Input
                  id="embed-delay-ms"
                  type="number"
                  min={0}
                  max={10000}
                  step={100}
                  value={delayMs}
                  onChange={(e) => setDelayMs(e.target.value)}
                  required
                />
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-text cursor-pointer">
              <input
                type="checkbox"
                checked={onlyOutdated}
                onChange={(e) => setOnlyOutdated(e.target.checked)}
                className="mt-0.5 rounded border-border"
              />
              <span>
                Only outdated or missing embeddings
                <span className="block text-text-muted">
                  Skips events that already have an embedding generated by the
                  active model.
                </span>
              </span>
            </label>

            {formError ? (
              <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {formError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setRegenOpen(false)}
                disabled={regenerating}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={regenerating}>
                {regenerating ? "Regenerating..." : "Start Regeneration"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmFullRegenOpen}
        onOpenChange={(open) => {
          if (!regenerating) setConfirmFullRegenOpen(open);
        }}
        title="Overwrite all event embeddings?"
        description={`You unchecked "Only outdated or missing embeddings". This will recompute and overwrite embeddings for all ${
          status?.totalEvents ?? 0
        } events using ${status?.model ?? "the active model"} (${
          status?.provider ?? "active provider"
        }), which may take longer and consume API quota. Continue?`}
        confirmLabel="Yes, regenerate all"
        confirmVariant="danger"
        loading={regenerating}
        onConfirm={() => executeRegenerate(Number(batchSize), Number(delayMs))}
      />
    </>
  );
}
