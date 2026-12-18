"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Loader2, Plus, Pencil, Trash2, SlidersHorizontal, Search, FolderPlus, Check } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select, Switch, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Badge, DemoTag, FoodMarker } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { inr, toRupees } from "@/lib/utils";

type Category = { id: string; name_en: string; name_hi: string; sort_order: number; is_active: number; is_demo: number };
type Item = {
  id: string;
  category_id: string;
  category_name: string;
  name_en: string;
  name_hi: string;
  description_en: string;
  price_paise: number;
  image_url: string;
  food_type: "veg" | "non_veg" | "egg";
  prep_time_minutes: number;
  spice_level: number;
  is_available: number;
  is_featured: number;
  is_combo: number;
  is_archived: number;
  is_demo: number;
};

export function MenuManager({ categories: initialCategories, items: initialItems }: { categories: Category[]; items: Item[] }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [items, setItems] = React.useState(initialItems);
  const [categories, setCategories] = React.useState(initialCategories);
  const [query, setQuery] = React.useState("");
  const [editing, setEditing] = React.useState<Item | "new" | null>(null);
  const [optionsFor, setOptionsFor] = React.useState<Item | null>(null);
  const [categoriesOpen, setCategoriesOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [showArchived, setShowArchived] = React.useState(false);

  const refresh = async () => {
    const data = await api<{ items: Item[] }>("/api/admin/menu");
    setItems(data.items);
    router.refresh();
  };

  const visible = items.filter((item) => {
    if (!showArchived && item.is_archived === 1) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.name_en.toLowerCase().includes(q) || item.category_name.toLowerCase().includes(q);
  });

  const saveItem = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(event.currentTarget);
    const payload = {
      nameEn: String(form.get("nameEn") ?? ""),
      nameHi: String(form.get("nameHi") ?? ""),
      descriptionEn: String(form.get("descriptionEn") ?? ""),
      categoryId: String(form.get("categoryId") ?? ""),
      priceRupees: Number(form.get("priceRupees") ?? 0),
      foodType: String(form.get("foodType") ?? "veg"),
      imageUrl: String(form.get("imageUrl") ?? ""),
      prepTimeMinutes: Number(form.get("prepTimeMinutes") ?? 20),
      spiceLevel: Number(form.get("spiceLevel") ?? 1),
      isAvailable: form.get("isAvailable") === "on",
      isFeatured: form.get("isFeatured") === "on",
      isCombo: form.get("isCombo") === "on",
    };
    setPending(true);
    try {
      if (editing === "new") {
        await api("/api/admin/menu", { method: "POST", body: payload });
        success("Dish added");
      } else if (editing) {
        await api("/api/admin/menu", { method: "PATCH", body: { id: editing.id, ...payload } });
        success("Dish updated");
      }
      await refresh();
      setEditing(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not save the dish.");
    } finally {
      setPending(false);
    }
  };

  const toggleAvailable = async (item: Item) => {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_available: item.is_available ? 0 : 1 } : i)));
    try {
      await api("/api/admin/menu", { method: "PATCH", body: { id: item.id, isAvailable: item.is_available !== 1 } });
      success(item.is_available ? `${item.name_en} marked unavailable` : `${item.name_en} is available again`);
    } catch (err) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_available: item.is_available } : i)));
      toastError("Could not update availability", err instanceof ApiClientError ? err.message : "");
    }
  };

  const archive = async (item: Item) => {
    if (!window.confirm(`Archive “${item.name_en}”? It disappears from the menu but past orders keep their record.`)) return;
    try {
      await api(`/api/admin/menu?id=${item.id}`, { method: "DELETE" });
      await refresh();
      success("Dish archived");
    } catch (err) {
      toastError("Could not archive", err instanceof ApiClientError ? err.message : "");
    }
  };

  const addCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api("/api/admin/categories", { method: "POST", body: { nameEn: String(form.get("nameEn") ?? ""), nameHi: String(form.get("nameHi") ?? "") } });
      const data = await api<{ items: Item[] }>("/api/admin/menu");
      setItems(data.items);
      router.refresh();
      success("Category added");
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      toastError("Could not add the category", err instanceof ApiClientError ? err.message : "");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Catalogue</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Menu</h1>
          <p className="mt-1 text-[11.5px] text-ash">
            {items.filter((i) => i.is_archived === 0).length} live dishes · {categories.length} categories
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setCategoriesOpen(true)}>
            <FolderPlus className="h-3.5 w-3.5" aria-hidden /> Categories
          </Button>
          <Button variant="primary" size="sm" onClick={() => setEditing("new")} disabled={!categories.length}>
            <Plus className="h-3.5 w-3.5" aria-hidden /> Add dish
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ash" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes"
            aria-label="Search dishes"
            className="h-9 w-56 border-2 border-ink/25 bg-white pl-8 pr-2 text-[12px]"
          />
        </div>
        <label className="flex items-center gap-1.5 text-[11px] text-charcoal/70">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="h-3.5 w-3.5 appearance-none border-2 border-ink checked:bg-ember" />
          Show archived
        </label>
      </div>

      <div className="overflow-x-auto border-2 border-ink bg-white">
        <table className="w-full min-w-[840px] text-left text-[12px]">
          <thead className="bg-ink text-ivory">
            <tr className="text-[9px] uppercase tracking-[0.12em]">
              <th className="px-3 py-2 font-semibold">Dish</th>
              <th className="px-2 py-2 font-semibold">Category</th>
              <th className="px-2 py-2 text-right font-semibold">Price</th>
              <th className="px-2 py-2 font-semibold">Prep</th>
              <th className="px-2 py-2 font-semibold">Available</th>
              <th className="px-3 py-2 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <tr key={item.id} className={`border-b border-ink/8 last:border-0 hover:bg-ivory/60 ${item.is_archived ? "opacity-50" : ""}`}>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div className="relative h-9 w-9 shrink-0 border border-ink/15 bg-ivory">
                      {item.image_url ? (
                        <Image src={item.image_url} alt="" fill sizes="36px" className="object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-[8px] text-ash">no img</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <FoodMarker type={item.food_type} className="scale-75" />
                        <span className="truncate">{item.name_en}</span>
                        {item.is_demo === 1 ? <DemoTag /> : null}
                        {item.is_featured === 1 ? <Badge tone="gold">Featured</Badge> : null}
                      </p>
                      <p className="truncate text-[10px] text-ash">{item.name_hi || "—"}</p>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-2 text-charcoal/75">{item.category_name}</td>
                <td className="px-2 py-2 text-right tabular-nums">{inr(item.price_paise)}</td>
                <td className="px-2 py-2 text-[11px] text-ash">{item.prep_time_minutes} min</td>
                <td className="px-2 py-2">
                  <Switch checked={item.is_available === 1} onChange={() => toggleAvailable(item)} label={`Availability of ${item.name_en}`} />
                </td>
                <td className="px-3 py-2">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => setOptionsFor(item)} title="Customisation options" aria-label={`Options for ${item.name_en}`} className="border border-ink/25 p-1.5 hover:bg-ivory">
                      <SlidersHorizontal className="h-3 w-3" />
                    </button>
                    <button onClick={() => setEditing(item)} title="Edit dish" aria-label={`Edit ${item.name_en}`} className="border border-ink/25 p-1.5 hover:bg-ivory">
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button onClick={() => archive(item)} title="Archive dish" aria-label={`Archive ${item.name_en}`} className="border border-ink/25 p-1.5 hover:bg-red-50 hover:text-red-700">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!visible.length ? (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-[12px] text-ash">
                  No dishes match. Add the restaurant&apos;s real dishes with the “Add dish” button.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* item editor */}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add a dish" : "Edit dish"} size="lg">
        <form onSubmit={saveItem} className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="m-name" required>Dish name (English)</Label>
              <Input id="m-name" name="nameEn" defaultValue={editing !== "new" ? editing?.name_en : ""} required invalid={Boolean(fields.nameEn)} />
              <FieldError>{fields.nameEn}</FieldError>
            </div>
            <div>
              <Label htmlFor="m-name-hi">Dish name (हिंदी)</Label>
              <Input id="m-name-hi" name="nameHi" defaultValue={editing !== "new" ? editing?.name_hi : ""} className="font-hindi" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="m-desc">Description</Label>
              <Textarea id="m-desc" name="descriptionEn" defaultValue={editing !== "new" ? editing?.description_en : ""} className="min-h-[70px] text-[13px]" placeholder="What the guest is ordering — ingredients, portion, style." />
            </div>
            <div>
              <Label htmlFor="m-cat" required>Category</Label>
              <Select id="m-cat" name="categoryId" defaultValue={editing !== "new" ? editing?.category_id : categories[0]?.id} required>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_en}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="m-price" required>Price in ₹</Label>
              <Input id="m-price" name="priceRupees" type="number" min={0} step="1" defaultValue={editing !== "new" ? toRupees(editing?.price_paise ?? 0) : ""} required invalid={Boolean(fields.priceRupees)} />
              <FieldError>{fields.priceRupees}</FieldError>
            </div>
            <div>
              <Label htmlFor="m-type" required>Food type</Label>
              <Select id="m-type" name="foodType" defaultValue={editing !== "new" ? editing?.food_type : "veg"}>
                <option value="veg">Vegetarian</option>
                <option value="non_veg">Non-vegetarian</option>
                <option value="egg">Contains egg</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="m-prep">Prep time (minutes)</Label>
              <Input id="m-prep" name="prepTimeMinutes" type="number" min={0} max={240} defaultValue={editing !== "new" ? editing?.prep_time_minutes : 20} />
            </div>
            <div>
              <Label htmlFor="m-spice">Spice level</Label>
              <Select id="m-spice" name="spiceLevel" defaultValue={editing !== "new" ? String(editing?.spice_level ?? 1) : "1"}>
                <option value="0">Mild</option>
                <option value="1">Medium</option>
                <option value="2">Spicy</option>
                <option value="3">Very spicy</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="m-image">Image URL</Label>
              <Input id="m-image" name="imageUrl" defaultValue={editing !== "new" ? editing?.image_url : ""} placeholder="https://… (Supabase Storage or any CDN URL)" />
              <p className="hint">
                Uploads use Supabase Storage when configured. Until then, paste an image URL — the owner must supply the real
                photographs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 border-t border-ink/10 pt-3">
            <label className="flex items-center gap-2 text-[12px]">
              <input type="checkbox" name="isAvailable" defaultChecked={editing !== "new" ? editing?.is_available === 1 : true} className="h-3.5 w-3.5 appearance-none border-2 border-ink checked:bg-ember" /> Available now
            </label>
            <label className="flex items-center gap-2 text-[12px]">
              <input type="checkbox" name="isFeatured" defaultChecked={editing !== "new" ? editing?.is_featured === 1 : false} className="h-3.5 w-3.5 appearance-none border-2 border-ink checked:bg-ember" /> Show on the homepage
            </label>
            <label className="flex items-center gap-2 text-[12px]">
              <input type="checkbox" name="isCombo" defaultChecked={editing !== "new" ? editing?.is_combo === 1 : false} className="h-3.5 w-3.5 appearance-none border-2 border-ink checked:bg-ember" /> This is a combo
            </label>
          </div>

          {error ? <p className="text-[12px] font-medium text-red-700">{error}</p> : null}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
              {editing === "new" ? "Add dish" : "Save changes"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* options editor */}
      {optionsFor ? <OptionsEditor item={optionsFor} onClose={() => setOptionsFor(null)} /> : null}

      {/* categories */}
      <Modal open={categoriesOpen} onClose={() => setCategoriesOpen(false)} title="Menu categories" size="md">
        <ul className="space-y-1.5">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center justify-between border border-ink/15 px-2.5 py-1.5 text-[12px]">
              <span>
                {c.name_en}
                {c.is_demo === 1 ? <DemoTag className="ml-1.5" /> : null}
              </span>
              <span className="text-[10px] uppercase text-ash">{items.filter((i) => i.category_id === c.id).length} dishes</span>
            </li>
          ))}
        </ul>
        <form onSubmit={addCategory} className="mt-4 border-t border-ink/10 pt-3">
          <Label htmlFor="cat-name" required>New category</Label>
          <div className="flex gap-2">
            <Input id="cat-name" name="nameEn" required placeholder="e.g. Live Grill" />
            <Button type="submit" variant="primary" size="sm" disabled={pending}>
              Add
            </Button>
          </div>
          <p className="hint">Add the restaurant&apos;s real menu sections. Categories can be renamed later.</p>
        </form>
      </Modal>
    </div>
  );
}

type Group = { id: string; name_en: string; is_required: number; max_select: number; options: Array<{ id: string; name_en: string; price_paise: number; is_default: number }> };

function OptionsEditor({ item, onClose }: { item: Item; onClose: () => void }) {
  const { success, error: toastError } = useToast();
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [pending, setPending] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ groups: Group[] }>(`/api/admin/modifiers?menuItemId=${item.id}`);
      setGroups(data.groups);
    } catch {
      setGroups([]);
    } finally {
      setLoading(false);
    }
  }, [item.id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const addGroup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api("/api/admin/modifiers", {
        method: "POST",
        body: {
          menuItemId: item.id,
          nameEn: String(form.get("groupName") ?? ""),
          isRequired: form.get("required") === "on",
          maxSelect: Number(form.get("maxSelect") ?? 1),
        },
      });
      await load();
      success("Option group added");
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      toastError("Could not add the group", err instanceof ApiClientError ? err.message : "");
    } finally {
      setPending(false);
    }
  };

  const addOption = async (groupId: string, event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api("/api/admin/modifiers?type=option", {
        method: "POST",
        body: {
          modifierId: groupId,
          nameEn: String(form.get("optionName") ?? ""),
          priceRupees: Number(form.get("optionPrice") ?? 0),
          isDefault: form.get("defaultOption") === "on",
        },
      });
      await load();
      success("Option added");
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      toastError("Could not add the option", err instanceof ApiClientError ? err.message : "");
    } finally {
      setPending(false);
    }
  };

  const remove = async (params: string) => {
    try {
      await api(`/api/admin/modifiers?${params}`, { method: "DELETE" });
      await load();
    } catch (err) {
      toastError("Could not delete", err instanceof ApiClientError ? err.message : "");
    }
  };

  return (
    <Modal open onClose={onClose} title={`Options · ${item.name_en}`} size="lg">
      {loading ? (
        <div className="skeleton h-24 w-full" />
      ) : groups.length ? (
        <div className="space-y-3">
          {groups.map((group) => (
            <div key={group.id} className="border-2 border-ink/20 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-bold">
                  {group.name_en}{" "}
                  <span className="ml-1 text-[10px] font-normal uppercase text-ash">
                    {group.is_required ? "required" : "optional"} · max {group.max_select}
                  </span>
                </p>
                <button onClick={() => remove(`groupId=${group.id}`)} className="text-[10px] font-bold uppercase text-red-700" aria-label={`Delete group ${group.name_en}`}>
                  Delete group
                </button>
              </div>
              <ul className="mt-2 space-y-1">
                {group.options.map((o) => (
                  <li key={o.id} className="flex items-center justify-between border border-ink/10 px-2 py-1 text-[11.5px]">
                    <span>
                      {o.name_en} {o.is_default ? <span className="text-[9px] uppercase text-ash">default</span> : null}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular-nums text-ash">{o.price_paise ? `+ ${inr(o.price_paise)}` : "included"}</span>
                      <button onClick={() => remove(`optionId=${o.id}`)} aria-label={`Delete option ${o.name_en}`} className="text-red-700">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  </li>
                ))}
                {!group.options.length ? <li className="text-[11px] text-ash">No options yet.</li> : null}
              </ul>
              <form onSubmit={(e) => addOption(group.id, e)} className="mt-2 flex gap-2">
                <input name="optionName" placeholder="Option name" required className="h-8 flex-1 border border-ink/25 px-2 text-[11.5px]" />
                <input name="optionPrice" type="number" min={0} step="1" placeholder="Extra ₹" className="h-8 w-20 border border-ink/25 px-2 text-[11.5px]" />
                <button type="submit" disabled={pending} className="h-8 border border-ink bg-ink px-2 text-[10px] font-bold uppercase text-ivory">
                  Add
                </button>
              </form>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[12px] text-ash">No option groups yet. Add portion sizes, spice level or add-ons below.</p>
      )}

      <form onSubmit={addGroup} className="mt-4 space-y-2 border-t-2 border-ink/10 pt-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em]">New option group</p>
        <div className="flex flex-wrap gap-2">
          <input name="groupName" placeholder="e.g. Portion" required className="h-9 flex-1 border-2 border-ink/25 px-2 text-[12px]" />
          <select name="maxSelect" className="h-9 border-2 border-ink/25 px-2 text-[12px]" aria-label="Maximum selections">
            <option value="1">Choose one</option>
            <option value="2">Choose up to 2</option>
            <option value="3">Choose up to 3</option>
          </select>
          <label className="flex items-center gap-1.5 text-[11px]">
            <input type="checkbox" name="required" className="h-3.5 w-3.5 appearance-none border-2 border-ink checked:bg-ember" /> Required
          </label>
          <button type="submit" disabled={pending} className="h-9 border-2 border-ink bg-ink px-3 text-[10px] font-bold uppercase text-ivory">
            Add group
          </button>
        </div>
      </form>
    </Modal>
  );
}
