# CAREX PILOT — Third-Party UI Components & Licenses

All imported UI components (from 21st.dev / shadcn/ui patterns or npm libraries) are audited for security (no remote scripts, no tracking, no `dangerouslySetInnerHTML`) and restyled to CAREX PILOT brand tokens (Manrope + DM Sans, flat grounds, radius hierarchy, Lucide icons, restrained motion).

## Core UI Primitives

| Component | Source / Author | URL | License | Audit Notes |
| :--- | :--- | :--- | :--- | :--- |
| `cn` utility (`clsx` + `tailwind-merge`) | shadcn/ui convention | https://ui.shadcn.com/ | MIT | Pure class-name merger; no DOM injection. |
| `Button` (`client/src/components/ui/Button.jsx`) | Authored in-repo following shadcn/ui button variant pattern | https://21st.dev/ (offline fallback noted per Section 4.5) | MIT | Brand-styled variants (`primary`, `secondary`, `ghost`, `danger`), sizes (`sm`, `md`, `lg`), loading spinner, `prefers-reduced-motion`. |
| `Input`, `Select`, `Textarea`, `Label` | Authored in-repo (shadcn/ui API conventions) | https://ui.shadcn.com/ | MIT | Accessible labels, `aria-invalid`, `aria-describedby`, `10px` radius, `44px` touch target. |
| `Card`, `Badge`, `Alert`, `Skeleton` | Authored in-repo (shadcn/ui API conventions) | https://ui.shadcn.com/ | MIT | Flat brand surfaces, `16px`/`28px`/`pill` radius tokens. |
| `Dialog` / `ConfirmDialog` | Authored in-repo using accessible dialog focus handling + Escape close | https://ui.shadcn.com/ | MIT | Used for all destructive confirmations (cancel, delete, reject). |
| `Toast` (`aria-live`) | Authored in-repo | — | MIT | Accessible live-region notifications for every action. |
| `lucide-react` | Lucide Contributors | https://lucide.dev/ | ISC | Single consistent stroke width icons (zero emojis). |
| `recharts` | Recharts Group | https://recharts.org/ | MIT | Data charts in dashboards. |
| `@fontsource/manrope`, `@fontsource/dm-sans` | Fontsource / Google Fonts | https://fontsource.org/ | SIL OFL 1.1 | Self-hosted fonts for strict CSP compliance. |

*Note on 21st.dev direct fetches:* External registry fetch was not run during offline sandbox scaffolding. Equivalent minimal, audited shadcn/ui-compatible components are authored cleanly in `client/src/components/ui/` with zero extra runtime bloat. Any future 21st.dev component imported into the repo must be appended here with exact author, page URL, and license.
