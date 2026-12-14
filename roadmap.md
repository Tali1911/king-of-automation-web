# Roadmap: 3D/WebGL Showpiece Redesign

## Phase 1 — Audit (done)
- [x] Explore agent: functional inventory (routes, forms, integrations, auth, tracking, SEO)
- [x] Write FUNCTIONALITY.md checklist (the contract)
- [x] Report design system + content to user

## Phase 2 — Design direction
- [x] Dark premium theme tokens (near-black bg, navy #0A2463 + cyan #33C3F0 accents, glass panels, noise)
- [x] Typography: display + body fonts

## Phase 3 — Dependencies
- [x] three, @react-three/fiber@^8.18, @react-three/drei@^9.122, @react-three/postprocessing@^2, gsap, lenis

## Phase 4 — Build (restyle only; zero functional changes)
- [x] Infrastructure: SceneCanvas (lazy), shaders, custom cursor, Preloader, ScrollProgress, hooks (mouse, reduced-motion, webgl support)
- [x] NavBar glass restyle, Footer restyle
- [x] Hero: full-screen 3D node-network + GLSL particle field, mouse-reactive
- [x] Home sections restyle (Problems, Services, WhyChooseUs, Pricing, TechStack, Testimonials, ContactCTA)
- [x] QuoteRequestModal, ServiceCalculator, WebsiteGuide, Chatbot, ServiceBooking, ConsultationBooking, FAQ, RelatedPosts/Services restyle
- [x] About, Services, Portfolio, Contact, Consultation, Blog, BlogPost, NotFound + service detail pages restyle
- [x] Scroll storytelling: GSAP ScrollTrigger reveals, parallax; Lenis smooth scroll
- [x] Page transitions between routes; preloader with progress
- [x] Improve homepage hero copy contrast with a layered dark scrim
- [x] Harmonize public page-title headers with the homepage's dark atmospheric theme

## Phase 5 — Constraints
- [ ] Admin portal untouched; no logic/data/endpoint changes
- [ ] Performance: lazy 3D, DPR cap, instancing, 60fps target
- [ ] Graceful degradation: mobile/low-power fallback, prefers-reduced-motion, WebGL fallback
- [ ] A11y: contrast, keyboard, focus, aria-hidden canvas
- [ ] Responsive 360px+; SEO tags intact

## Phase 6 — Verify
- [ ] Build + lint clean
- [ ] FUNCTIONALITY.md walkthrough (forms, API calls)
- [ ] Lighthouse perf check + report
- [ ] Summary of changes

## Notes
- Git: cannot run stateful git commands (branch/commit) per environment rules — changes applied directly; noted to user.

## Invoice PDF total correction
- [x] Prevent invoice and quotation rows/totals from overflowing the page.
- [x] Verify the attached invoice's KES 49,500.00 total and multi-page exports with regression tests and visual PDF inspection; admin download click remains unverified without a signed-in session.

## Accounting overview
- [x] Add an Accounting tab under Content Management with currency-separated invoice revenue, receivables, and quotation estimates.
- [x] Calculate totals from saved line items, keep accepted quotations separate from invoiced revenue, and verify summary rules with tests.

## Client Vault
- [x] Admin-only Client Vault tab (clients, projects, encrypted credentials, search, copy as .env), incl. email providers like Zoho
- [x] Import from Portfolio button pre-fills vault from portfolio projects
- [ ] Vault tables created in the database (waits on the user running the Client Vault SQL)
