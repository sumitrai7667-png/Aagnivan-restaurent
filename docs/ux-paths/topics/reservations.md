# Topic: reservations

## STORY-004: Family books a table for Saturday

**Type**: medium
**Topic**: reservations
**Persona**: Anita, booking a 4-person table for Saturday 8 pm.
**Goal**: Reserve a table and see confirmation.
**Preconditions**: Reservation settings present.
**Ideal path**: 4 — open reservations, pick date/party, submit, confirmation.
**Alternate paths**: none found.

### Steps
1. Open /reservations -> form with date/time/party fields.
2. Pick a future date and party size -> availability check responds.
3. Fill contact details, submit -> confirmation state.
4. Invalid input (past date) -> inline error, no submit.

### Variations
- Logged-in customer: contact fields may prefill.

### Edge Cases
- Fully booked slot -> honest message, no fake success.
