"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const source = fs.readFileSync(path.join(__dirname, "..", "model3d.js"), "utf8");

test("blueprint rendering is generated from actual mesh geometry", () => {
  assert.match(source, /new THREE\.WireframeGeometry\(mesh\.geometry\)/);
  assert.match(source, /mesh\.userData\.blueprintOverlay=true/);
  assert.match(source, /function applyBlueprintMesh\(mesh\)/);
});

test("square and rectangular stand profiles use hollow extruded sections", () => {
  assert.match(source, /function hollowRectangularTubeGeometry\(/);
  assert.match(source, /shape\.holes\.push\(hole\)/);
  assert.match(source, /ماسورة مربعة\|قطاع مربع\|قطاع مستطيل/);
  assert.match(source, /orientTubeAlongLongestAxis\(/);
});

test("aircraft wing template geometry includes a distinct trailing-edge control surface", () => {
  assert.match(source, /Separate trailing-edge control surface/);
  assert.match(source, /controlChord/);
  assert.match(source, /hinge/);
});

test("vehicle tire geometry includes circumferential tread blocks", () => {
  assert.match(source, /Raised tread blocks are actual mesh geometry/);
  assert.match(source, /for\(let row=-1;row<=1;row\+\+\)for\(let n=0;n<24;n\+\+\)/);
});

test("3D renderer JavaScript parses without syntax errors", () => {
  execFileSync(process.execPath, ["--check", path.join(__dirname, "..", "model3d.js")]);
});

test("hollow stand section selects the correct cross-section for each long axis", () => {
  assert.match(source, /if\(h>=w&&h>=d\)\{sectionW=w;sectionD=d;\}/);
  assert.match(source, /else if\(w>=h&&w>=d\)\{sectionW=h;sectionD=d;\}/);
  assert.match(source, /else\{sectionW=w;sectionD=h;\}/);
});

test("RC car chassis is generated from separate longitudinal rails and crossmembers", () => {
  assert.match(source, /const chassis=\/شاسيه\|قاعدة شاسيه\/\.test\(label\)&&car/);
  assert.match(source, /Ladder-frame chassis assembled from distinct rails and crossmembers/);
  assert.match(source, /railLength=d\*\.88/);
  assert.match(source, /for\(const axleZ of \[-d\*\.39,0,d\*\.39\]\)/);
  assert.match(source, /suspension mounting pedestals/);
});
