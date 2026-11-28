# Phase 02 design foundation

- Stack: Next.js 16, React 19, TypeScript strict, Tailwind CSS 4
- Hairline UI catalog inspected on 2026-11-28: 263 React components, shadcn registry installation, CSS-variable themes, reduced-motion support
- Licensing: component registry is MIT; paid templates are not included or copied
- Initial route is a production-buildable foundation screen with no lead fixtures or fabricated telemetry
- Canonical dark tokens from the manifest are established in `app/globals.css`
- Responsive first checkpoint: single-column mobile metrics below 700px

## Responsive AppShell checkpoint

- Desktop: 280px analytics rail, globe-first center, 340px control/inspector rail
- 1024-1279px: analytics rail collapses and the inspector remains available
- 768-1023px: full-width viewport with rails removed from the primary canvas
- Below 768px: compact header, safe bottom navigation, touch-sized globe controls
- Theme preference is persisted before hydration; reduced-motion and keyboard focus are supported
- Agency and brand use different color and shape/glyph treatments

Automated screenshots passed with no horizontal overflow at 360x800, 390x844,
768x1024, 1024x768, 1280x800, 1440x900, and 1920x1080 in dark and light themes.
The images in `screenshots/` contain explicitly labeled development fixtures only.

## Interactive globe checkpoint

- The primary canvas uses `react-globe.gl` 2.38.0 with Three.js 0.187.0, loaded client-side so the Next.js server render remains stable.
- The sphere uses local Earth Blue Marble and topology assets referenced by the official renderer examples, so geographic detail works without a runtime CDN dependency.
- Agency and brand fixtures use distinct circle and square HTML markers plus coordinate points and labels.
- Marker selection animates the camera to the selected location; pause, zoom, and reset controls operate through the globe's imperative API.
- Globe material, atmosphere, and point colors respond to the persisted dark/light theme.
- Auto-rotation respects reduced-motion preferences, and a clear fallback is shown when WebGL is unavailable.
- A `ResizeObserver` keeps the canvas fitted to the responsive center pane.
- The live-site suite asserts a real WebGL canvas, all three markers, globe controls, view remounting, theme persistence, mobile navigation, console cleanliness, and horizontal overflow.

## Component registry checkpoint

The `/design-system` route now documents reusable button, KPI, empty, and error primitives.
It includes default, focus, selected, disabled, loading, danger, empty, and announced error
states. The live-site Playwright suite verifies both application routes, theme persistence,
view switching, keyboard focus, mobile navigation, console output, and horizontal overflow.

Run the persistent-site test with `node scripts/test_local_site.mjs` while port 4174 is active.

Next checkpoint: connect admitted lead records to the globe while preserving the current fixture-only development boundary.
