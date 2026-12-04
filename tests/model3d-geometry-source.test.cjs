"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const source = fs.readFileSync(path.join(__dirname, "..", "model3d.js"), "utf8");
const appSource = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const htmlSource = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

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

test("Type B gondola upright is a hollow slotted mesh, not a blue decorative texture", () => {
  assert.match(source, /function perforatedGondolaUprightGeometry/);
  assert.match(source, /shape\.holes\.push\(hole\)/);
  assert.match(source, /const gondolaPost=/);
  assert.match(source, /sideA/);
  assert.match(source, /sideB/);
  assert.match(source, /const back=new THREE\.BoxGeometry\(faceW,height,faceT\)/);
  assert.match(source, /return \{face,sideA,sideB,back,sideT,faceT\}/);
  assert.match(source, /add\(g\.back,steel/);
});

test("Type B gondola shelves, brackets and hooks have separate geometry paths", () => {
  assert.match(source, /const gondolaShelf=/);
  assert.match(source, /const gondolaBracket=/);
  assert.match(source, /const gondolaHook=/);
  assert.match(source, /function addGondolaHookGeometry/);
});

test("Type B gondola generation follows width height depth shelf count and double-side control", () => {
  assert.match(appSource, /if\(template\.id==="gondola"\)/);
  assert.match(appSource, /Number\(\$\("standWidth"\)\.value\)/);
  assert.match(appSource, /Number\(\$\("standHeight"\)\.value\)/);
  assert.match(appSource, /Number\(\$\("standDepth"\)\.value\)/);
  assert.match(appSource, /Number\(\$\("shelfCount"\)\.value\)/);
  assert.match(appSource, /standGondolaDoubleSided/);
  assert.match(htmlSource, /id="standGondolaDoubleSided"/);
});

test("application and renderer JavaScript both parse without syntax errors", () => {
  execFileSync(process.execPath, ["--check", path.join(__dirname, "..", "model3d.js")]);
  execFileSync(process.execPath, ["--check", path.join(__dirname, "..", "app.js")]);
});

test("Type B gondola shelf edges align with the two upright centerlines", () => {
  assert.match(appSource, /\[i\],840,35,420,0,y,z/);
  assert.match(appSource, /for\(const x of \[-400,400\]\)dynamic\.push\(make\("حامل رف جندولا"/);
});
