# Launch on shagunshopping.com

**Intent:** the new shop replaces the current one at shagunshopping.com, for real customers and as a resume project.

**Goals:** run on free plans to start; prove it on a test address first; switch back quickly if it fails.
**Non-goals:** moving old customers or orders (not yet decided), courier, GST invoices, new design work.
**Anti-goals:** touching the old site or its database before the new one is proven; shipping test or demo data as real.

## Approaches
| Option | Trade-off |
|---|---|
| Vercel (site) + Render (API) + Neon (Postgres), test address first | Free to start, familiar; Render free sleeps and has no lasting disk. **Chosen.** |
| One paid server running everything | No sleeping, simple; monthly cost and server upkeep. |
| Push the new code into the old repository | Fast; breaks the live shop. Rejected. |

## Decisions
- New GitHub repository; the old one stays connected to the old site.
- Photos uploaded by the owner go to Cloudinary.
- Production refuses to start without Razorpay, Resend and Cloudinary settings.
- First set-up creates the owner and imports the catalogue once, without the invented demo barcodes. Stock counts are copied and must be checked by the owner before the switch.

## Open (owner)
- What on the old site must be kept (customers, orders, later-added products)?
- Live Razorpay keys.
