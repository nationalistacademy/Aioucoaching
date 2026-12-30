# React Diagram Studio migration

**Route:** `/study/diagram`  
**Status:** React preview implementation on `feat/react-everywhere-foundation`.

## Scope
- Manual flowchart and mind-map builder with editable text nodes.
- Explicit node-to-node connections with optional labels.
- React-rendered SVG preview; user labels remain text nodes rather than HTML.
- Local SVG and PNG export, plus browser print.
- Responsive editor, visible keyboard focus and reduced-motion support.
- No AI provider, API key, network request, external CDN or account data.

## Safety and parity boundaries
The legacy `tools/diagram-generator.html` remains unchanged and operational. Its AI generation and sequence/graph modes are not represented as migrated. This React preview intentionally provides manual flowchart and mind-map authoring only. Diagram content remains in the current browser tab and is not persisted or uploaded.

## Verification
Automated source-contract tests cover route/catalogue registration, editing, connections, safe text rendering, local exports and responsive/accessibility styles. Browser QA and full CI remain required before this migration can be considered verified. No production route cutover, backend change or deployment is included.
