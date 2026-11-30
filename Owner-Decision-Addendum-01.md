# Naseej B2 — Owner Decision Addendum 01

**Base specification:** Naseej B2 — Implementation Specification v1.2  
**Decision authority:** Project owner  
**Status:** Three owner decisions approved; independent consistency review pending  
**Scope:** `densitySource`, Density Override, and calculation Fingerprint  
**Implementation authorization:** Not granted

## 1. Purpose

This addendum records three explicit decisions made by the project owner for B2 v1.2. It supplements the specification for review purposes. It does not by itself establish consistency with the complete specification or authorize implementation.

## 2. Decision 1 — `densitySource`

**Approved decision: Copy the source verbatim.**

Copy the value from:

`materials[materialId].source`

to:

`record.material.densitySource`

The value must be copied as-is. Do not infer, reinterpret, normalize, substitute, or invent a source. Do not apply a fallback or default when the catalog source is absent or invalid.

The independent reviewer must verify that this mapping is compatible with the complete v1.2 specification, including the relevant material catalog, Part Record, and output sections.

## 3. Decision 2 — Density Override

**Approved decision: Density Override is not permitted in B2 v1.2.**

No density override is permitted at any of these levels:

- Material
- Logical Part
- Physical Occurrence

The density used by B2 must come from the applicable material catalog entry. Any future override capability requires a separate specification and explicit project-owner approval. It must not be introduced implicitly in B2 v1.2.

## 4. Decision 3 — Calculation Fingerprint

**Approved decision: Include `densitySource` in the calculation Fingerprint.**

`densitySource` must be included in the canonical fingerprint inputs.

If all other inputs remain unchanged and `densitySource` alone changes, the canonical fingerprint and resulting digest must change.

The independent reviewer must verify the exact canonicalization and hashing requirements against §12.2 and all related sections of the complete v1.2 specification.

## 5. Scope and restrictions

These decisions:

- Apply to B2 v1.2 only.
- Do not authorize changes to B1.
- Do not authorize creation or modification of `part-mass.js`.
- Do not authorize changes to JavaScript, tests, HTML, CSS, or the original specification.
- Do not constitute final approval of the complete B2 specification.
- Do not waive or satisfy the prerequisites in §18.
- Require independent review against the complete v1.2 specification before the addendum is declared ready for attachment.

## 6. Required independent review

The reviewer must:

1. Read the complete B2 v1.2 specification and this addendum.
2. Check each of the three decisions against the relevant sections and identify any conflicts or ambiguities.
3. Verify whether any B1 change is required, using the actual B1 archive contents.
4. Review every prerequisite in §18 and classify it with evidence.
5. Report missing references as not verifiable; do not infer their contents.
6. Make no implementation or source-file changes.

## 7. Current authorization

**The three decisions above are approved by the project owner.**

**The addendum's consistency with the full B2 v1.2 specification remains subject to independent verification.**

**No B2 implementation is authorized by this document.**
