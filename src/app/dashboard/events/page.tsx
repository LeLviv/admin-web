"use client";

import * as React from "react";
import Image from "next/image";
import { Pencil, Plus, Search, Tags, Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { resolveMediaUrl } from "@/lib/media";
import type { EventRequestPayload, EventResponse, PageResponse } from "@/lib/types";
import { PageHeader } from "@/components/page-header";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 16);
}

function toLocalDateTimeString(value: string): string {
  return value.length === 16 ? `${value}:00` : value;
}

export default function EventsPage() {
  const { notify } = useToast();
  const [events, setEvents] = React.useState<EventResponse[]>([]);
  const [page, setPage] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [totalElements, setTotalElements] = React.useState(0);
  const [loading, setLoading] = React.useState(true);

  const [categories, setCategories] = React.useState<string[]>([]);
  const [categoriesLoading, setCategoriesLoading] = React.useState(true);

  const [searchTitle, setSearchTitle] = React.useState("");
  const [filterCategory, setFilterCategory] = React.useState("");
  const [freeOnly, setFreeOnly] = React.useState(false);
  const [upcomingOnly, setUpcomingOnly] = React.useState(false);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingEvent, setEditingEvent] = React.useState<EventResponse | null>(
    null
  );
  const [saving, setSaving] = React.useState(false);

  // Category management modal state
  const [categoriesOpen, setCategoriesOpen] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState("");
  const [categorySaving, setCategorySaving] = React.useState(false);
  const [categoryError, setCategoryError] = React.useState<string | null>(null);
  const [deletingCategory, setDeletingCategory] = React.useState<string | null>(
    null
  );

  // Event form fields
  const [title, setTitle] = React.useState("");
  const [host, setHost] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [eventStart, setEventStart] = React.useState("");
  const [eventEnd, setEventEnd] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [closestStation, setClosestStation] = React.useState("");
  const [price, setPrice] = React.useState("0");
  const [electricityGroup, setElectricityGroup] = React.useState("");
  const [url, setUrl] = React.useState("");
  const [thumbnail, setThumbnail] = React.useState<File | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = React.useState<EventResponse | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);

  const loadCategories = React.useCallback(async () => {
    setCategoriesLoading(true);
    try {
      const data = await apiFetch<string[]>("api/v1/events/categories");
      setCategories(data);
    } catch (err) {
      notify({
        title: "Failed to load categories",
        description: err instanceof ApiError ? err.message : undefined,
        tone: "error",
      });
    } finally {
      setCategoriesLoading(false);
    }
  }, [notify]);

  const loadEvents = React.useCallback(
    async (targetPage: number) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          size: "10",
          freeOnly: String(freeOnly),
          upcomingOnly: String(upcomingOnly),
        });
        if (searchTitle.trim()) {
          params.set("title", searchTitle.trim());
        }
        if (filterCategory) {
          params.set("category", filterCategory);
        }
        const data = await apiFetch<PageResponse<EventResponse>>(
          `api/v1/events?${params.toString()}`
        );
        setEvents(data.content);
        setTotalPages(data.totalPages);
        setTotalElements(data.totalElements);
        setPage(data.number);
      } catch (err) {
        notify({
          title: "Failed to load events",
          description: err instanceof ApiError ? err.message : undefined,
          tone: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [filterCategory, freeOnly, notify, searchTitle, upcomingOnly]
  );

  React.useEffect(() => {
    let active = true;
    apiFetch<string[]>("api/v1/events/categories")
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((err) => {
        if (active) {
          notify({
            title: "Failed to load categories",
            description: err instanceof ApiError ? err.message : undefined,
            tone: "error",
          });
        }
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  React.useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: "0",
      size: "10",
      freeOnly: String(freeOnly),
      upcomingOnly: String(upcomingOnly),
    });
    if (searchTitle.trim()) {
      params.set("title", searchTitle.trim());
    }
    if (filterCategory) {
      params.set("category", filterCategory);
    }
    apiFetch<PageResponse<EventResponse>>(
      `api/v1/events?${params.toString()}`
    )
      .then((data) => {
        if (!active) return;
        setEvents(data.content);
        setTotalPages(data.totalPages);
        setTotalElements(data.totalElements);
        setPage(data.number);
      })
      .catch((err) => {
        if (active) {
          notify({
            title: "Failed to load events",
            description: err instanceof ApiError ? err.message : undefined,
            tone: "error",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterCategory, freeOnly, notify, searchTitle, upcomingOnly]);

  function openCreate() {
    setEditingEvent(null);
    setTitle("");
    setHost("");
    setCategory("");
    setDescription("");
    setEventStart("");
    setEventEnd("");
    setLocation("");
    setClosestStation("");
    setPrice("0");
    setElectricityGroup("");
    setUrl("");
    setThumbnail(null);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(ev: EventResponse) {
    setEditingEvent(ev);
    setTitle(ev.title);
    setHost(ev.host);
    setCategory(ev.category || "");
    setDescription(ev.description || "");
    setEventStart(toLocalInput(ev.eventStart));
    setEventEnd(toLocalInput(ev.eventEnd));
    setLocation(ev.location);
    setClosestStation(ev.closestStation || "");
    setPrice(String(ev.price));
    setElectricityGroup(ev.electricityGroup || "");
    setUrl(ev.url || "");
    setThumbnail(null);
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsedPrice = Number(price);
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      setFormError("Price must be a non-negative integer.");
      return;
    }

    if (eventEnd && eventStart && eventEnd < eventStart) {
      setFormError("Event end time cannot be before start time.");
      return;
    }

    const payload: EventRequestPayload = {
      title: title.trim(),
      host: host.trim(),
      category: category.trim() || undefined,
      description: description.trim() || undefined,
      eventStart: toLocalDateTimeString(eventStart),
      eventEnd: eventEnd ? toLocalDateTimeString(eventEnd) : null,
      location: location.trim(),
      closestStation: closestStation.trim() || undefined,
      price: parsedPrice,
      electricityGroup: electricityGroup.trim() || undefined,
      url: url.trim() || undefined,
    };

    const formData = new FormData();
    formData.append(
      "data",
      new Blob([JSON.stringify(payload)], { type: "application/json" })
    );
    if (thumbnail) {
      formData.append("thumbnail", thumbnail);
    }

    setSaving(true);
    try {
      if (editingEvent) {
        await apiFetch<EventResponse>(`api/admin/events/${editingEvent.id}`, {
          method: "PUT",
          body: formData,
        });
        notify({ title: "Event updated", tone: "success" });
      } else {
        await apiFetch<EventResponse>("api/admin/events", {
          method: "POST",
          body: formData,
        });
        notify({ title: "Event created", tone: "success" });
      }
      setFormOpen(false);
      await loadEvents(page);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to save event."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch<void>(`api/admin/events/${deleteTarget.id}`, {
        method: "DELETE",
      });
      notify({ title: "Event deleted", tone: "success" });
      setDeleteTarget(null);
      await loadEvents(page);
    } catch (err) {
      notify({
        title: "Failed to delete event",
        description: err instanceof ApiError ? err.message : undefined,
        tone: "error",
      });
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    setCategoryError(null);
    setCategorySaving(true);
    try {
      const params = new URLSearchParams({ name: trimmed });
      await apiFetch<string>(
        `api/admin/events/categories?${params.toString()}`,
        { method: "POST" }
      );
      setNewCategoryName("");
      notify({ title: "Category added", tone: "success" });
      await loadCategories();
    } catch (err) {
      setCategoryError(
        err instanceof ApiError ? err.message : "Failed to add category."
      );
    } finally {
      setCategorySaving(false);
    }
  }

  async function handleRemoveCategory(name: string) {
    setCategoryError(null);
    setDeletingCategory(name);
    try {
      await apiFetch<void>(
        `api/admin/events/categories/${encodeURIComponent(name)}`,
        { method: "DELETE" }
      );
      if (filterCategory === name) {
        setFilterCategory("");
      }
      notify({ title: "Category removed", tone: "success" });
      await loadCategories();
    } catch (err) {
      setCategoryError(
        err instanceof ApiError ? err.message : "Failed to remove category."
      );
    } finally {
      setDeletingCategory(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Events"
        description={`Create, update, and remove public events (${totalElements} total).`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setNewCategoryName("");
                setCategoryError(null);
                setCategoriesOpen(true);
              }}
            >
              <Tags className="h-4 w-4" />
              <span>Manage Categories</span>
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              <span>New Event</span>
            </Button>
          </div>
        }
      />

      <Card className="mb-4">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
            <Input
              placeholder="Search by title..."
              className="pl-9"
              value={searchTitle}
              onChange={(e) => setSearchTitle(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:w-48"
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-xs text-text cursor-pointer">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="rounded border-border"
            />
            Free only
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-text cursor-pointer">
            <input
              type="checkbox"
              checked={upcomingOnly}
              onChange={(e) => setUpcomingOnly(e.target.checked)}
              className="rounded border-border"
            />
            Upcoming only
          </label>
        </CardContent>
      </Card>

      {loading ? (
        <p className="py-10 text-center text-sm text-text-muted">
          Loading events...
        </p>
      ) : events.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-text-muted">
            No events match the current filters.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => {
            const thumbSrc = resolveMediaUrl(ev.thumbnailUrl);
            return (
              <Card key={ev.id}>
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4 min-w-0">
                    {thumbSrc ? (
                      <a
                        href={thumbSrc}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0"
                        title="Open thumbnail"
                      >
                        <Image
                          src={thumbSrc}
                          alt={ev.title}
                          width={56}
                          height={56}
                          unoptimized
                          className="h-14 w-14 rounded-md border border-border object-cover transition-opacity hover:opacity-85"
                        />
                      </a>
                    ) : null}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-text">
                          {ev.title}
                        </h3>
                        <Badge tone={ev.price === 0 ? "success" : "neutral"}>
                          {ev.price === 0 ? "Free" : `${ev.price} UAH`}
                        </Badge>
                        {ev.category ? (
                          <Badge tone="neutral">{ev.category}</Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {ev.host} · {ev.location}
                      </p>
                      <p className="mt-1 text-xs text-text-muted">
                        {new Date(ev.eventStart).toLocaleString()}
                        {ev.eventEnd
                          ? ` — ${new Date(ev.eventEnd).toLocaleString()}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(ev)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(ev)}
                      aria-label={`Delete ${ev.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="mt-5 flex items-center justify-between text-xs text-text-muted">
          <span>
            Page {page + 1} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page === 0}
              onClick={() => void loadEvents(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page + 1 >= totalPages}
              onClick={() => void loadEvents(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog open={categoriesOpen} onOpenChange={setCategoriesOpen}>
        <DialogContent
          title="Event Categories"
          description="Add or remove categories available for events."
        >
          <div className="space-y-4">
            <form onSubmit={handleAddCategory} className="flex gap-2">
              <Input
                placeholder="New category name..."
                maxLength={256}
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <Button
                type="submit"
                disabled={categorySaving || !newCategoryName.trim()}
              >
                <Plus className="h-4 w-4" />
                <span>{categorySaving ? "Adding..." : "Add"}</span>
              </Button>
            </form>

            {categoryError ? (
              <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {categoryError}
              </p>
            ) : null}

            {categoriesLoading ? (
              <p className="py-6 text-center text-xs text-text-muted">
                Loading categories...
              </p>
            ) : categories.length === 0 ? (
              <p className="rounded-md border border-border py-6 text-center text-xs text-text-muted">
                No categories yet. Add one above.
              </p>
            ) : (
              <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-md border border-border">
                {categories.map((cat) => (
                  <li
                    key={cat}
                    className="flex items-center justify-between px-3 py-2 text-sm text-text"
                  >
                    <span className="truncate">{cat}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={deletingCategory === cat}
                      onClick={() => void handleRemoveCategory(cat)}
                      aria-label={`Remove ${cat}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCategoriesOpen(false)}
              >
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent
          title={editingEvent ? "Edit Event" : "Create Event"}
          description="Fill in the event details. Thumbnail uploads are limited to 5 MB."
        >
          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <Label htmlFor="ev-title">Title *</Label>
              <Input
                id="ev-title"
                required
                maxLength={256}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="ev-host">Host *</Label>
                <Input
                  id="ev-host"
                  required
                  maxLength={256}
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="ev-price">Price (UAH) *</Label>
                <Input
                  id="ev-price"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ev-location">Location *</Label>
              <Input
                id="ev-location"
                required
                maxLength={512}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="ev-category">Category</Label>
                <select
                  id="ev-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">None</option>
                  {editingEvent?.category &&
                  !categories.includes(editingEvent.category) ? (
                    <option value={editingEvent.category} disabled>
                      {editingEvent.category} (removed)
                    </option>
                  ) : null}
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="ev-station">Closest Station</Label>
                <Input
                  id="ev-station"
                  maxLength={256}
                  placeholder="Bus/tram stop"
                  value={closestStation}
                  onChange={(e) => setClosestStation(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="ev-electricity">Electricity Group</Label>
                <select
                  id="ev-electricity"
                  value={electricityGroup}
                  onChange={(e) => setElectricityGroup(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">None</option>
                  {[
                    "1.1",
                    "1.2",
                    "2.1",
                    "2.2",
                    "3.1",
                    "3.2",
                    "4.1",
                    "4.2",
                    "5.1",
                    "5.2",
                    "6.1",
                    "6.2",
                  ].map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="ev-start">Start *</Label>
                <Input
                  id="ev-start"
                  type="datetime-local"
                  required
                  value={eventStart}
                  onChange={(e) => setEventStart(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="ev-end">End</Label>
                <Input
                  id="ev-end"
                  type="datetime-local"
                  value={eventEnd}
                  onChange={(e) => setEventEnd(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ev-url">External URL</Label>
              <Input
                id="ev-url"
                type="url"
                maxLength={512}
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="ev-desc">Description</Label>
              <Textarea
                id="ev-desc"
                maxLength={4096}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="ev-thumb">
                Thumbnail {editingEvent ? "(leave empty to keep current)" : ""}
              </Label>
              {editingEvent && resolveMediaUrl(editingEvent.thumbnailUrl) ? (
                <div className="mb-2 flex items-center gap-3">
                  <Image
                    src={resolveMediaUrl(editingEvent.thumbnailUrl)!}
                    alt={editingEvent.title}
                    width={48}
                    height={48}
                    unoptimized
                    className="h-12 w-12 rounded-md border border-border object-cover"
                  />
                  <a
                    href={resolveMediaUrl(editingEvent.thumbnailUrl)!}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-info hover:underline"
                  >
                    View current thumbnail
                  </a>
                </div>
              ) : null}
              <Input
                id="ev-thumb"
                type="file"
                accept="image/*"
                onChange={(e) => setThumbnail(e.target.files?.[0] ?? null)}
              />
            </div>

            {formError ? (
              <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {formError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingEvent
                    ? "Save changes"
                    : "Create event"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete event?"
        description={`This will permanently remove "${deleteTarget?.title ?? ""}" and its thumbnail.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}