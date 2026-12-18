# Topic: account-auth

## STORY-005: New customer registers and reviews an order

**Type**: medium
**Topic**: account-auth
**Persona**: Vikram, first-time customer creating an account.
**Goal**: Register, sign in, see order history and add an address.
**Preconditions**: Fresh test email available.
**Ideal path**: 5 — register, land signed-in, open account, add address, view orders.
**Alternate paths**: login page for returning users.

### Steps
1. Open /register, fill name/email/phone/password -> account created, signed in.
2. Visit /account -> summary shows orders/reservations links.
3. Open /account/addresses -> add an address -> appears in list.
4. Open /account/orders -> history (possibly empty state).
5. Duplicate registration with same email -> clear error.

### Variations
- Login via /login with the new credentials.

### Edge Cases
- Weak password -> validation message.
- Logged-out visit to /account -> redirected to /login.
