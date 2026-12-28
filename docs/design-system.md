# YuMes Baytna design system

Reference: https://github.com/agent-crafts/YuMes (main), specifically src/YuMes.Web/wwwroot/css/site.css, Views/Shared/_YuMesMark.cshtml and wwwroot/images/favicon.svg.

All theme values live in src/theme/tokens.css. Components consume semantic CSS variables, not raw palette values. Add typography, spacing, radius and state tokens there as needed. The Brand component uses the original YuMes mark geometry with currentColor. The standalone favicon is an exact upstream snapshot and must be synchronized when brand colors change (external SVGs cannot inherit page CSS variables).

This is a local token source, not yet a shared cross-repository package. No dark theme or business features are introduced.

## Navigation
Lucide icons are defined with routes in src/client/routes.ts. Sidebar groups and controls are localized. Icon size, stroke, colors and sidebar widths use tokens. Desktop collapse preference persists locally; mobile navigation remains expanded when opened regardless of desktop preference. Icon-only links retain accessible names and native title tooltips.

## Mobile navigation
At 720px and below the desktop sidebar and toolbar are replaced by a sticky branded header and native modal dialog drawer. The drawer opens at inline start, shares Navigation with desktop, locks body scrolling, restores trigger focus, closes on backdrop, Escape, navigation or desktop resize, and respects reduced motion. Verify on mobile browsers and keyboard before merge.

## Typography
Tajawal is the shared Arabic and Latin UI font, self-hosted through @fontsource/tajawal (400, 500, 700). The body font is defined in --font-body; monospace remains available for technical text and the English brand badge. Vite bundles font assets for Cloudflare delivery without a runtime Google Fonts request.

For displayed numbers, pass `numberLocale(locale)` from `src/client/utils/localized-numbers.ts` to `Intl.NumberFormat` or `Intl.DateTimeFormat`. It uses Arabic-Indic digits in Arabic and Latin digits in English. Use `localizeDigits` for display strings with fixed punctuation or leading zeros. Keep identifiers, numeric input values and API payloads in their original format.

## Mobile bottom navigation
The mobile shell adds fixed Home, Requests, Add, Finances and Calendar navigation. Routes and quick-action destinations are centralized in routes.ts. The native modal quick-add sheet links to existing module placeholders only; no financial mutations are implemented. Safe-area insets and content padding protect the fixed bar. Desktop remains unchanged. Verify RTL/LTR, focus, resizing, safe areas and narrow screens before merge.

The mobile bottom bar floats above the safe area with tokenized frosted glass, blur, radius and shadow. Unsupported backdrop filters and reduced-transparency preferences use an opaque surface.

## Compact responsive typography
Page titles use 22px mobile / 26px desktop, sections 18px / 20px, card titles 16px, body 14px, secondary 12px, navigation 14px, bottom labels 11px and metric values 28px / 32px. All sizes, weights, heading line height and title spacing are centralized in tokens.css. The mobile brand retains its independent 19px token. Tajawal and navigation geometry remain unchanged.

Desktop branding uses a compact 36px header, 33px mark, 27px wordmark and 12px product badge, with independent tokens. Mobile branding is unchanged.

The compact mobile drawer is capped at 240px and 72vw, with reduced internal spacing and 18px navigation icons. The 44px minimum touch target is preserved.

## Catalog item picker

The bulk-selection checkbox stays in the picker footer above the divider that separates it from the Save selection and Cancel buttons. It applies to the entire current category, even during search, and shows a mixed state for partial selection. Checking it adds only active items; unchecking it clears the category's selection. Changes are staged until Save selection.
