# Fix: settings saves no longer wipe other sections' toggles

**Finding:** Saving any Admin → Settings tab (e.g. Reservations) silently turned OFF every toggle in the other tabs (delivery, pickup, dine-in, COD, alert-on-new-order). This made checkout render an empty fulfilment list and disabled Place Order — customers could not order at all.

**Root cause:** `components/admin/settings-panel.tsx` renders only the ACTIVE tab's fields, but the submit handler looped over the full `TOGGLES` list and wrote `payload[name] = form.get(name) !== null`. For toggles not in the DOM, `form.get()` returns null → explicit `false` sent to `PATCH /api/admin/settings`, which applied it.

**Fix:** Iterate the checkboxes actually rendered in the form (`querySelectorAll("input[type=checkbox][name]")`) and write `checked` for those only. Un-rendered toggles are no longer touched; the API only updates provided fields. Removed the now-unused `TOGGLES` constant.

**Verification:**
- `npm run typecheck` — clean
- Production rebuild + restart — OK
- Repro before fix: saving Reservations tab reset service toggles to 0 (observed in DB)
- After fix: saved Reservations tab → DB still `{delivery:1, pickup:1, dinein:1, cod:1, online_payment:0, reservation:1}` ✅
- Customer checkout again shows DELIVERY / PICKUP / DINE-IN with COD + Pay-at-pickup only, no online payment UI ✅
