# UX Path Catalog: Agnivaan Grill House

Generated: 2026-12-15
Total Stories: 6
Coverage: 5/5 feature areas (quick depth)

## Summary
| Type | Count |
|------|-------|
| Short | 2 |
| Medium | 3 |
| Long | 1 |

## Coverage Matrix
| Feature Area | Stories | Gaps |
|--------------|---------|------|
| Menu browsing | STORY-001 | gallery, faq untested |
| Cart/checkout/order | STORY-002, STORY-003 | Razorpay live pay untested (test mode) |
| Reservations | STORY-004 | admin side untested |
| Account/auth | STORY-005 | settings, reservations history |
| Admin back office | STORY-006 | coupons/delivery/staff/tables managers |

## Story Dependency Graph
```text
STORY-002 (order) -> STORY-006 (admin advances order)
STORY-005 (register) -> STORY-004 (prefill)
```

## All Stories
See docs/ux-paths/topics/*.md (STORY-001..006 as defined there).

## Redundancy Candidates
- Add-to-cart from menu card and from item detail — check consistent behavior.
- Order status shown in /track and in account orders — check consistency.

## Gaps & Recommendations
- Admin managers (coupons, delivery, staff, tables, settings) not walked in this run; recommend a --full pass later.
