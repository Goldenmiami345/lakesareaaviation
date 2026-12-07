# Pick the exact airplane each course is priced with

## Where things stand today

Partly yes. Prices are grouped by rate line, e.g. one "Cessna 172" line shared by all the 172s. Change that line and these follow it:
- Rates page and every course and program total
- Program and specialty course pages ("As low as...")
- The training-plan estimator

Gaps:
- Courses point at a rate line, not a specific airplane. Giving one 172 its own price splits it off, and courses stay on the shared line. The owner can't say "CFI is priced with N6717A".
- Nothing on the Rates page shows which courses a price affects.
- A few prices are typed straight into the page and don't follow the rates: "$100" intro flight (home journey and Intro Flights page), "$129" scenic flight, and "Under $50K" on the home page.
- The downloadable rate sheet PDF is a fixed file and doesn't change when rates are saved.

## What we'll build

1. **"Priced with" picks a specific airplane.** Each program and course gets an airplane picker (e.g. Cessna 172 N6717A). It defaults to today's behavior: 172 for most, Apache for multi, Taylorcraft for tailwheel. The single-engine/multi-engine rule stays. The price comes from that airplane's own price, or its shared line if it has none.
2. **"Used by" tags on the Rates page.** Next to each airplane or rate line, small tags list the courses priced with it, e.g. "Used by: CFI, CFII, Commercial". Before saving, the existing impact preview lists every total that will change, old and new.
3. **Per-plane price changes keep courses attached.** If the owner gives the airplane a course uses its own price, that course follows the new price automatically.
4. **Typed-in prices become live.** The intro flight and scenic flight prices read from the rates. "Under $50K" is a promise, not a sum, so it stays as text. The impact preview warns if the Zero to CFI total goes over $50K.
5. **Rate sheet PDF.** The downloadable PDF is a fixed file. The Rates page will offer a printable version that always shows current prices, and the PDF gets rebuilt at each publish.

Saving updates every page right away, as it does now, with history and restore.

## Technical details
- `rates-engine.ts`: `assign[option]` may hold a registration; resolve reg → own extraRental line (from `catalog.edits` / planePriceChange) → shared line. Keep line names as valid values for older saves.
- `catalog-forms` / admin-rates pickers list registrations grouped by line, filtered by `isMultiEngineLine`.
- New `usedBy(rates, catalog)` helper powers the tags and the impact preview, and adds a $50K threshold check.
- Intro/scenic prices become `RateText` keys in site_rates; no schema change (JSON config).
- Tests in admin-pricing.test.ts: choosing N6717A for CFI and changing N6717A's price changes the CFI total; another 172's price doesn't; the single-engine rule still holds.
