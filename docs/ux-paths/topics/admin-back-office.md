# Topic: admin-back-office

## STORY-006: Owner logs in and advances an order

**Type**: medium
**Topic**: admin-back-office
**Persona**: Owner of Agnivaan Grill House at the counter.
**Goal**: Sign in to /admin, see dashboard, move an order's status.
**Preconditions**: Owner credentials from .data/owner-credentials.txt (test DB).
**Ideal path**: 4 — login, dashboard, open orders, change status.
**Alternate paths**: none found.

### Steps
1. Open /admin/login, sign in with owner credentials -> dashboard.
2. Open /admin/orders -> order list with statuses.
3. Open an order detail -> status controls.
4. Advance status -> reflected in list and on customer /track.
5. Kitchen board /admin/kitchen renders live board.

### Variations
- Menu manager: toggle an item availability.

### Edge Cases
- Wrong password -> error, no session.
- Logged-out visit to /admin/orders -> redirected to /admin/login (middleware).
