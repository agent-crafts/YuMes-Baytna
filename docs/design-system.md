# YuMes Baytna design system

Reference: https://github.com/agent-crafts/YuMes (main), specifically src/YuMes.Web/wwwroot/css/site.css, Views/Shared/_YuMesMark.cshtml and wwwroot/images/favicon.svg.

All theme values live in src/theme/tokens.css. Components consume semantic CSS variables, not raw palette values. Add typography, spacing, radius and state tokens there as needed. The Brand component uses the original YuMes mark geometry with currentColor. The standalone favicon is an exact upstream snapshot and must be synchronized when brand colors change (external SVGs cannot inherit page CSS variables).

This is a local token source, not yet a shared cross-repository package. No dark theme or business features are introduced.

## Navigation
Lucide icons are defined with routes in src/client/routes.ts. Sidebar groups and controls are localized. Icon size, stroke, colors and sidebar widths use tokens. Desktop collapse preference persists locally; mobile navigation remains expanded when opened regardless of desktop preference. Icon-only links retain accessible names and native title tooltips.
