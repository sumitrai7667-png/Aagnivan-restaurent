# Topic: cart-checkout-order

## STORY-002: Guest orders delivery to home

**Type**: long
**Topic**: cart-checkout-order
**Persona**: Rohan, hungry, no account, wants biryani delivered.
**Goal**: Complete a delivery order and get a tracking token.
**Preconditions**: Menu seeded; demo/test payment path available.
**Ideal path**: 6 — add item, open cart, checkout, fill address, confirm, see confirmation.
**Alternate paths**: add-to-cart from item detail page vs menu card.

### Steps
1. Add a dish to cart from /menu -> cart badge/count updates.
2. Open /cart -> line, quantity controls, subtotal visible.
3. Proceed to /checkout -> delivery/pickup choice.
4. Fill guest contact + delivery address -> form validates.
5. Submit order -> confirmation with order token.
6. Visit /track, enter token -> order status shown.

### Variations
- Pickup instead of delivery: no address needed.

### Edge Cases
- Checkout with empty cart -> blocked with clear message.
- Invalid pincode outside delivery zones -> rejected with reason.
- Invalid coupon code -> error, totals unchanged.

## STORY-003: Coupon changes the total

**Type**: short
**Topic**: cart-checkout-order
**Persona**: Sana, budget-conscious student with a coupon code.
**Goal**: Apply a valid coupon and see the discount reflected.
**Preconditions**: A known active coupon exists in the seeded DB.
**Ideal path**: 3 — open cart, enter code, see new total.
**Alternate paths**: none found.

### Steps
1. Add item, open /cart, find coupon field.
2. Enter valid code -> discount line appears, total drops.
3. Enter invalid code -> clear error, total unchanged.

### Edge Cases
- Coupon below minimum order -> rejected with reason.
