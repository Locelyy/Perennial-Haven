# AGENTS.md — Instructions for AI Coding Agent

## 1. Mission

Build the PerennialHaven website as a minimal, elegant flower catalogue with an interactive Three.js 3D viewer.

The website is a catalogue first. Its one commerce feature is the online payment the owners requested (December 2026): fixed-price items can be paid through Midtrans Snap and picked up at a studio point. It is not a full online store.

The owners also requested (December 2026) customer reviews, a help desk contact page, and a way for the studio to delete bad reviews. See the README's reviews section.

## 2. Mandatory Reading Order

Before implementation, read:
1. `docs/PRD.md`
2. `docs/DESIGN_SYSTEM.md`
3. `docs/INFORMATION_ARCHITECTURE.md`
4. `docs/TECHNICAL_SPEC.md`
5. `docs/CONTENT_AND_CATALOG.md`
6. `docs/IMPLEMENTATION_PLAN.md`

If this file is placed inside `docs/`, adjust paths accordingly.

## 3. Non-Negotiable Design Constraints

- Brand name must be exactly `PerennialHaven`.
- Visual direction: minimalist botanical editorial.
- Hero must be a **single full-width/full-screen image composition**.
- Hero must NOT be split into two columns.
- Hero copy must be minimal: brand name and one short tagline at most.
- Do not create a logo. The logo area is intentionally empty until the real logo is provided.
- Product catalogue images must remain empty placeholders.
- Do not use stock images, web search images, generated flower images, or unrelated photos to fill catalogue slots.
- Hero image is also not supplied yet; prepare its full-bleed image slot without inventing an asset.
- Gallery images remain empty until official assets are provided.
- Do not create a fake 3D flower model.

## 4. Product Scope Constraints

Allowed:
- Browse catalogue.
- Filter categories.
- View product details.
- Explore an available 3D model.
- View gallery/about information when supplied.

Requested and implemented (December 2026):
- Checkout and payment through Midtrans Snap for fixed-price items only (`/checkout/:slug`, pick-up only). Items priced "Mulai dari …" or on request keep the message-the-studio flow. See the README's payment section.
- Studio reviews (`/reviews`): 1–5 stars, name and text, published at once; the latest three show on Home. Reviews are about the studio, not shown on product cards.
- Help & Contact (`/contact`): common questions answered only from what the site already does, plus a contact form whose messages are kept for the studio.
- Studio admin page (`/studio`, one password in `STUDIO_ADMIN_PASSWORD`): read contact messages and delete reviews or messages. It is the only admin surface; there are no user accounts.

Not allowed unless explicitly requested:
- Cart.
- Checkout.
- Payment.
- Order placement.
- Buy Now / Add to Cart.
- Login/register.
- Admin dashboard beyond the `/studio` moderation page.
- Inventory or stock management.
- Ratings or reviews on product cards or product pages.
- Unrequested customization builder.

## 5. Source of Truth

Use the documentation and the supplied PerennialHaven catalogue PDF as the source of truth.

- Do not invent product names or descriptions.
- Do not invent prices.
- Do not invent product dimensions.
- Do not invent store address, opening hours, contact details, brand history, or claims.
- If information is missing, leave it blank, omit it, or mark it as pending internally.
- Preserve the product data in `CONTENT_AND_CATALOG.md`.

## 6. Repository Safety

Before editing:
- Inspect the existing repository.
- Identify framework, package manager, scripts, dependencies, and conventions.
- Do not overwrite existing working code blindly.
- Do not replace package manager or lockfile.
- Do not upgrade dependencies without a reason.
- Do not install additional packages if existing dependencies can solve the task.
- Do not restructure the entire project unless necessary.

If the current project stack differs from the suggested stack in the technical spec, follow the existing project unless the user explicitly asks for migration.

## 7. Implementation Quality

- Use reusable components.
- Keep catalogue data separate from UI.
- Use clear TypeScript types if the project uses TypeScript.
- Keep components reasonably small and focused.
- Use semantic HTML and accessible controls.
- Ensure responsive behavior.
- Handle missing assets gracefully.
- Lazy-load 3D models.
- Clean up Three.js resources and event listeners.
- Avoid unnecessary animation and visual effects.
- Do not leave dead buttons or fake interactions.
- Every visible control must work or be clearly non-interactive.

## 8. Three.js Integration Rules

- Wait for the real GLB/GLTF model path before wiring a product to a model.
- Build the viewer to accept a model path/URL as a prop or data field.
- If no model exists, show a clean empty state.
- Implement rotate/zoom/pan with a suitable controls implementation.
- Provide reset view.
- Add fullscreen only if it can be implemented reliably.
- Handle loading and model-load errors.
- Do not load every product model on the catalogue page.
- Do not claim 3D functionality is complete until tested with a real model.

## 9. Placeholder Rules

Use neutral blank surfaces with fixed aspect ratios for missing product/gallery images. Do not add:
- Flower illustrations.
- Emoji flowers.
- Stock photos.
- Generated photos.
- Random gradients intended to imitate imagery.
- Fake model previews.

The placeholder should preserve layout dimensions and be easy to replace with the actual asset later.

## 10. Working Process

Work in small phases:
1. Audit repository.
2. Report existing stack and proposed file changes.
3. Implement foundation and design tokens.
4. Implement landing page.
5. Implement catalogue and product details.
6. Implement 3D viewer integration layer.
7. Add gallery/about structure.
8. Run quality checks.

After each major phase:
- Summarize files changed.
- Explain important implementation decisions.
- Report tests/build commands and results.
- List assets or information still needed.

Do not claim that a feature works if it has not been run or tested.

## 11. Definition of Done

- [ ] Brand naming is correct.
- [ ] Hero is one full-bleed image composition, not split columns.
- [ ] Logo remains empty.
- [ ] Catalogue images remain blank placeholders.
- [ ] Product data matches the supplied catalogue.
- [ ] No e-commerce features beyond the requested Midtrans checkout (no cart, accounts, delivery or stock).
- [ ] Category filtering works.
- [ ] Product details work.
- [ ] 3D viewer has graceful empty/loading/error states.
- [ ] Real model loads when supplied.
- [ ] Viewer controls work with the real model.
- [ ] Responsive layout works.
- [ ] Build/typecheck/lint pass where scripts exist.
- [ ] No broken assets or obvious console errors.
