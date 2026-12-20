"use client";

import * as React from "react";
import { Ban, Plus, Search } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import {
  FINE_TYPES,
  type CreateFineRequestPayload,
  type FineResponse,
  type FineStatus,
  type FineType,
} from "@/lib/types";
import { PageHeader } from "@/components/page-header";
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
import { Input, Label, Textarea } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";

function statusTone(status: FineStatus) {
  if (status === "PAID") return "success" as const;
  if (status === "CANCELLED") return "danger" as const;
  return "warning" as const;
}

function formatKopiyok(amount: number) {
  return `${(amount / 100).toFixed(2)} UAH`;
}

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function toIsoString(value: string): string | null {
  if (!value.trim()) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export default function FinesPage() {
  const { notify } = useToast();

  // Create form state
  const [fineNumber, setFineNumber] = React.useState("");
  const [fineType, setFineType] = React.useState<FineType>("PARKING");
  const [licensePlate, setLicensePlate] = React.useState("");
  const [amountKopiyok, setAmountKopiyok] = React.useState("");
  const [violationTitle, setViolationTitle] = React.useState("");
  const [violationDetails, setViolationDetails] = React.useState("");
  const [articleCode, setArticleCode] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [issuedAt, setIssuedAt] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [earlyDiscountEnabled, setEarlyDiscountEnabled] = React.useState(true);
  const [creating, setCreating] = React.useState(false);

  // Lookup state
  const [lookupMode, setLookupMode] = React.useState<"number" | "id">("number");
  const [lookupQuery, setLookupQuery] = React.useState("");
  const [lookingUp, setLookingUp] = React.useState(false);
  const [selectedFine, setSelectedFine] = React.useState<FineResponse | null>(
    null,
  );

  // Cancel state
  const [cancelTarget, setCancelTarget] = React.useState<FineResponse | null>(
    null,
  );
  const [cancelling, setCancelling] = React.useState(false);

  const requiresPlate =
    fineType === "PARKING" || fineType === "TRAFFIC_RULES";

  async function handleCreateFine(e: React.FormEvent) {
    e.preventDefault();
    const parsedAmount = Number(amountKopiyok);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      notify({
        title: "Invalid amount",
        description: "Amount in kopiyok must be a positive number.",
        tone: "error",
      });
      return;
    }

    setCreating(true);
    try {
      const payload: CreateFineRequestPayload = {
        fineNumber: fineNumber.trim(),
        fineType,
        licensePlate: licensePlate.trim() || null,
        amountKopiyok: Math.round(parsedAmount),
        violationTitle: violationTitle.trim(),
        violationDetails: violationDetails.trim() || null,
        articleCode: articleCode.trim() || null,
        location: location.trim() || null,
        issuedAt: toIsoString(issuedAt),
        dueDate: toIsoString(dueDate),
        earlyDiscountEnabled,
      };

      const created = await apiFetch<FineResponse>("api/admin/fines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      setSelectedFine(created);
      setFineNumber("");
      setLicensePlate("");
      setAmountKopiyok("");
      setViolationTitle("");
      setViolationDetails("");
      setArticleCode("");
      setLocation("");
      setIssuedAt("");
      setDueDate("");

      notify({
        title: "Fine created",
        description: `Fine ${created.fineNumber} (${formatKopiyok(created.originalAmountKopiyok)})`,
        tone: "success",
      });
    } catch (err) {
      notify({
        title: "Failed to create fine",
        description: err instanceof ApiError ? err.message : undefined,
        tone: "error",
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const query = lookupQuery.trim();
    if (!query) return;

    setLookingUp(true);
    try {
      const path =
        lookupMode === "number"
          ? `api/v1/fines/lookup?${new URLSearchParams({ number: query }).toString()}`
          : `api/v1/fines/${encodeURIComponent(query)}`;
      const fine = await apiFetch<FineResponse>(path);
      setSelectedFine(fine);
    } catch (err) {
      setSelectedFine(null);
      notify({
        title: "Fine not found",
        description: err instanceof ApiError ? err.message : undefined,
        tone: "error",
      });
    } finally {
      setLookingUp(false);
    }
  }

  async function handleCancelFine() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiFetch<void>(`api/admin/fines/${cancelTarget.id}/cancel`, {
        method: "PATCH",
      });
      notify({
        title: "Fine cancelled",
        description: `Fine ${cancelTarget.fineNumber} has been cancelled.`,
        tone: "success",
      });
      if (selectedFine?.id === cancelTarget.id) {
        setSelectedFine({ ...selectedFine, status: "CANCELLED" });
      }
      setCancelTarget(null);
    } catch (err) {
      notify({
        title: "Failed to cancel fine",
        description: err instanceof ApiError ? err.message : undefined,
        tone: "error",
      });
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fines"
        description="Issue new fines, look up existing fines by number or ID, and cancel active fines."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Issue fine</CardTitle>
            <CardDescription>
              Creates a new fine.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateFine} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="fineNumber">Fine number *</Label>
                  <Input
                    id="fineNumber"
                    required
                    maxLength={64}
                    placeholder="LV-2026-0001"
                    value={fineNumber}
                    onChange={(e) => setFineNumber(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fineType">Fine type *</Label>
                  <SelectField
                    value={fineType}
                    onValueChange={(v) => setFineType(v as FineType)}
                    options={FINE_TYPES.map((t) => ({ value: t, label: t }))}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="licensePlate">
                    License plate{requiresPlate ? " *" : ""}
                  </Label>
                  <Input
                    id="licensePlate"
                    required={requiresPlate}
                    maxLength={32}
                    placeholder="BC1234AA"
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amountKopiyok">Amount (kopiyok) *</Label>
                  <Input
                    id="amountKopiyok"
                    type="number"
                    min={1}
                    step={1}
                    required
                    placeholder="34000"
                    value={amountKopiyok}
                    onChange={(e) => setAmountKopiyok(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="violationTitle">Violation title *</Label>
                <Input
                  id="violationTitle"
                  required
                  maxLength={255}
                  placeholder="Parking in a no-parking zone"
                  value={violationTitle}
                  onChange={(e) => setViolationTitle(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="violationDetails">Violation details</Label>
                <Textarea
                  id="violationDetails"
                  placeholder="Optional description of the violation"
                  value={violationDetails}
                  onChange={(e) => setViolationDetails(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="articleCode">Article code</Label>
                  <Input
                    id="articleCode"
                    maxLength={64}
                    placeholder="КУпАП ст. 122 ч. 1"
                    value={articleCode}
                    onChange={(e) => setArticleCode(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    maxLength={255}
                    placeholder="Svobody Ave, 12"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="issuedAt">Issued at</Label>
                  <Input
                    id="issuedAt"
                    type="datetime-local"
                    value={issuedAt}
                    onChange={(e) => setIssuedAt(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dueDate">Due date</Label>
                  <Input
                    id="dueDate"
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={earlyDiscountEnabled}
                  onChange={(e) => setEarlyDiscountEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border border-border"
                />
                Enable early payment discount
              </label>

              <Button type="submit" disabled={creating}>
                <Plus className="h-4 w-4" />
                {creating ? "Creating..." : "Create fine"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Find fine</CardTitle>
              <CardDescription>
                Look up a fine by number or UUID.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLookup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="lookupMode">Search by</Label>
                  <SelectField
                    value={lookupMode}
                    onValueChange={(v) => setLookupMode(v as "number" | "id")}
                    options={[
                      { value: "number", label: "Fine number" },
                      { value: "id", label: "Fine ID (UUID)" },
                    ]}
                  />
                </div>
                <div className="flex gap-2">
                  <Input
                    required
                    placeholder={
                      lookupMode === "number"
                        ? "LV-2026-0001"
                        : "00000000-0000-0000-0000-000000000000"
                    }
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                  />
                  <Button type="submit" disabled={lookingUp}>
                    <Search className="h-4 w-4" />
                    {lookingUp ? "Searching..." : "Lookup"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {selectedFine ? (
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="font-mono text-base">
                    {selectedFine.fineNumber}
                  </CardTitle>
                  <CardDescription>{selectedFine.violationTitle}</CardDescription>
                </div>
                <Badge tone={statusTone(selectedFine.status)}>
                  {selectedFine.status}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd>{selectedFine.fineType}</dd>
                  <dt className="text-muted-foreground">License plate</dt>
                  <dd>{selectedFine.licensePlate ?? "—"}</dd>
                  <dt className="text-muted-foreground">Original amount</dt>
                  <dd>{formatKopiyok(selectedFine.originalAmountKopiyok)}</dd>
                  <dt className="text-muted-foreground">Payable amount</dt>
                  <dd>{formatKopiyok(selectedFine.payableAmountKopiyok)}</dd>
                  <dt className="text-muted-foreground">Discount active</dt>
                  <dd>
                    {selectedFine.discountActive
                      ? `Yes (until ${formatDateTime(selectedFine.discountUntil)})`
                      : "No"}
                  </dd>
                  <dt className="text-muted-foreground">Article code</dt>
                  <dd>{selectedFine.articleCode ?? "—"}</dd>
                  <dt className="text-muted-foreground">Location</dt>
                  <dd>{selectedFine.location ?? "—"}</dd>
                  <dt className="text-muted-foreground">Issued at</dt>
                  <dd>{formatDateTime(selectedFine.issuedAt)}</dd>
                  <dt className="text-muted-foreground">Due date</dt>
                  <dd>{formatDateTime(selectedFine.dueDate)}</dd>
                  <dt className="text-muted-foreground">Paid at</dt>
                  <dd>{formatDateTime(selectedFine.paidAt)}</dd>
                </dl>

                {selectedFine.violationDetails ? (
                  <div className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                    {selectedFine.violationDetails}
                  </div>
                ) : null}

                {selectedFine.status === "UNPAID" ? (
                  <Button
                    variant="danger"
                    onClick={() => setCancelTarget(selectedFine)}
                  >
                    <Ban className="h-4 w-4" />
                    Cancel fine
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        title="Cancel fine"
        description={
          cancelTarget
            ? `Are you sure you want to cancel fine ${cancelTarget.fineNumber}? This action cannot be undone.`
            : ""
        }
        confirmLabel="Cancel fine"
        confirmVariant="danger"
        loading={cancelling}
        onConfirm={handleCancelFine}
      />
    </div>
  );
}
