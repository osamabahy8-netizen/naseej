# Naseej — Project Continuation Snapshot

Snapshot branch: `feature/micro-quad-v1`
Previous verified branch head before this document: `971403cdbd939baf08137f955c85a68fd85fba1f`
Pull request: #8 (Draft, open; not merged into `main`).

## Included work in this branch

- Existing Naseej application and its current source tree, retained rather than rewritten.
- Product catalog family filter for fixtures, aircraft/drones, cars, and toys/robots.
- Catalog envelope dimensions calculated from current template part boxes; these are model-derived envelopes, not manufacturer-certified dimensions.
- Three.js technical display: translucent mesh surfaces plus cyan wireframe generated from each mesh's actual triangle geometry, including imported mesh traversal.
- Micro Quad V1 model and the visual/electronics placeholder work documented in PR #8.
- Square/rectangular stand profiles can generate hollow extruded sections when their profile labels match the supported square/rectangular section names.
- Aircraft wing template has a separate trailing-edge control-surface mesh and hinge reference derived from the wing envelope.
- Vehicle tire template has circumferential tread-block meshes.
- Source-level regression checks for wireframe geometry, hollow sections, aircraft control surface and tire tread.
- Node regression workflow at `.github/workflows/naseej-node-tests.yml`.

## Verification status

The latest recorded workflow run for commit `971403cdbd939baf08137f955c85a68fd85fba1f` reported 26 passed, 0 failed, 1 skipped. The skipped test requires the separately distributed Phase 2 example ZIP.

The source-level checks do not establish that all product families render correctly, that model dimensions match real products, or that assemblies are manufacturable. No physical Android device test, complete 3D collision test, structural analysis, aerodynamic validation, or physical assembly validation is claimed.

## Next engineering work

1. Build distinct, source-backed car body geometry (chassis, cabin/glazing, wheel arches, bumpers, wheels, axles and interfaces) rather than relying on generic boxes.
2. Build aircraft-specific fuselage, wing planforms/profiles, tail surfaces, control surfaces, propulsion mounts and landing gear with explicit dimensions and coordinate conventions.
3. Improve fixture connections: explicit joints, fasteners, hole/slot geometry, tube intersections and assembly constraints.
4. Add per-part inspection: part identity, dimensions, material/provenance, connection references and visibility/isolation.
5. Add true 3D interference checks and dimensional regression tests using known reference assemblies.
6. Validate rendering, touch controls, performance and memory on the target Android device.

## Engineering rules

- Preserve the existing application; do not replace the project with a new demo.
- Do not infer manufacturer dimensions or motor/battery/propeller fit. Mark unverified values as provisional and request source dimensions.
- A wireframe view reveals only existing mesh geometry; it does not create missing internal detail.
- Keep PR #8 as Draft and do not merge to `main` until the owner approves and validation evidence is available.
- Do not claim manufacturing or flight readiness without physical fit and safety validation.

## Type B Gondola implementation (2026-12-04)

- Added a dedicated Type B double-sided supermarket gondola model path.
- Uprights are assembled from side walls and a front plate with repeated actual slot cut-outs (Shape holes), rather than painted slot marks.
- Shelves are modeled with separate folded front/rear lips.
- Shelf support brackets and red display hooks are separate meshes.
- Existing width, height, depth and shelf-count controls now drive the Type B model; a new double-sided checkbox toggles rear shelves/hooks.
- The cut-list/BOM uses the resulting component records. Mass remains unknown unless material density/mass data are supplied; no guessed weight is presented.
- The hook profile is a visual proposed interface only. Actual slot pitch, hook stock diameter, fit/retention and load capacity require a real sample/specification and physical test.
- Latest source-level regression workflow was triggered for commit `779fe9b335bd8c6b7fb1d02ffbb6ad89425f3f4b`; result pending at time of this update.
