# Topic: menu-browsing

## STORY-001: First-time visitor finds a dish

**Type**: short
**Topic**: menu-browsing
**Persona**: Priya, a Giridih resident deciding dinner on her phone at 6 pm.
**Goal**: See what the restaurant serves and the price of a starter.
**Preconditions**: Menu seeded with real dishes; home page loads.
**Ideal path**: 2 — open menu, tap a category; reasoning: browse → item.
**Alternate paths**: none found.

### Steps
1. Open http://localhost:3000 -> home hero renders, no console errors.
2. Navigate to /menu -> categories and dish cards with prices render.
3. Open a dish detail (/menu/[slug]) -> name, description, price, add-to-cart control.

### Variations
- Search/filter within the menu for a dish name.

### Edge Cases
- Direct open of an unknown /menu/xyz slug -> not-found response, no crash.
