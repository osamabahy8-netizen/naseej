"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require("node:path").join(__dirname, "..", "micro-quad-v1.js"), "utf8");
const context = { Math, Object, Array, Set };
vm.runInNewContext(source, context, { filename: "micro-quad-v1.js" });
const api = context.NaseejMicroQuadV1;

test("Micro Quad V1 exposes the documented reference dimensions", () => {
  assert.ok(api);
  assert.equal(api.SPEC.diagonalMotorSpacing, 75);
  assert.equal(api.SPEC.propellerDiameter, 40);
  assert.equal(api.SPEC.propellerBlades, 3);
  assert.equal(api.SPEC.motorCount, 4);
});

test("builder creates four motors, four ducts, and twelve three-blade elements", () => {
  const parts = api.buildParts();
  const report = api.validateParts(parts);
  assert.equal(report.motorCount, 4);
  assert.equal(report.ductCount, 4);
  assert.equal(report.propellerBladeCount, 12);
  assert.equal(report.uniqueIds, true);
});

test("motor centers preserve 75 mm diagonal spacing", () => {
  const parts = api.buildParts();
  const motors = parts.filter((part) => /^mq1-motor-(FL|FR|RL|RR)$/.test(part.id));
  assert.equal(motors.length, 4);
  const a = motors[0], b = motors[3];
  const distance = Math.hypot(a.x - b.x, a.z - b.z);
  assert.ok(Math.abs(distance - 75) < 1e-9);
});

test("ducts, arms, motor pads and the flight controller are represented", () => {
  const parts = api.buildParts();
  assert.equal(parts.filter((part) => /^mq1-duct-(FL|FR|RL|RR)$/.test(part.id) && part.type === "torus").length, 4);
  assert.equal(parts.filter((part) => /^mq1-arm-(FL|FR|RL|RR)$/.test(part.id)).length, 4);
  assert.equal(parts.filter((part) => part.id === "mq1-body-shell" || part.id === "mq1-body-top").length, 2);
  assert.equal(parts.filter((part) => part.id.startsWith("mq1-motor-pad-")).length, 4);
  assert.equal(parts.some((part) => part.id === "mq1-fc-pcb"), true);
  assert.equal(parts.some((part) => part.id === "mq1-battery-envelope"), false);
});

test("nominal propeller-to-guard and adjacent-guard clearances are positive", () => {
  const report = api.validateParts(api.buildParts());
  assert.equal(report.nominalBladeToGuardClearance, 1.25);
  assert.ok(report.nominalAdjacentGuardGap > 7.5 && report.nominalAdjacentGuardGap < 7.6);
  assert.match(report.clearanceBasis, /Nominal 2D/);
});

test("selected F411 AIO footprint fits the nominal central body envelope", () => {
  const report = api.validateParts(api.buildParts());
  assert.equal(report.flightController.model, "GEPRC TAKER F411-12A-E 1~2S AIO");
  assert.equal(report.flightController.boardWidth, 30.5);
  assert.equal(report.flightController.boardDepth, 30.5);
  assert.equal(report.flightController.mountingPatternX, 25.5);
  assert.equal(report.flightController.mountingPatternZ, 25.5);
  assert.equal(report.flightController.mountingHole, "M2");
  assert.equal(report.flightControllerFootprintFit.nominalFootprintFitsBody, true);
  assert.equal(report.flightControllerFootprintFit.bodyWidthMarginEachSide, 1.75);
  assert.equal(report.flightControllerFootprintFit.bodyDepthMarginEachEnd, 6.25);
  assert.equal(report.flightControllerFootprintFit.mountingHolesImplemented, false);
});

test("1103 motor mounting pattern remains blocked until exact SKU drawing is confirmed", () => {
  assert.equal(api.SPEC.motorMount.status, "blocked");
  assert.equal(api.SPEC.motorMount.pattern, null);
  assert.match(api.SPEC.motorKVStatus, /unverified/);
});

test("F411 AIO board envelope and provisional four-point standoffs are present", () => {
  const parts = api.buildParts();
  const report = api.validateParts(parts);
  assert.equal(parts.filter((part) => part.id === "mq1-fc-pcb").length, 1);
  assert.equal(report.flightControllerMount.modeled, true);
  assert.equal(report.flightControllerMount.standoffCount, 4);
  assert.deepEqual(Array.from(report.flightControllerMount.boardEnvelopeMm), [30.5, 1.6, 30.5]);
  assert.deepEqual(Array.from(report.flightControllerMount.mountingPatternMm), [25.5, 25.5]);
  assert.match(report.flightControllerMount.hardwareStatus, /provisional/);
});

test("battery envelope is omitted until real dimensions and placement are supplied", () => {
  const parts = api.buildParts();
  const report = api.validateParts(parts);
  assert.equal(report.batteryEnvelope.modeled, false);
  assert.equal(parts.some((part) => part.id === "mq1-battery-envelope"), false);
});

test("battery envelope can be added parametrically without inventing a battery SKU", () => {
  const envelope = { width: 20, height: 7, depth: 28, x: 0, y: 17, z: 0 };
  const parts = api.buildParts({ batteryEnvelope: envelope });
  const report = api.validateParts(parts);
  const battery = parts.find((part) => part.id === "mq1-battery-envelope");
  assert.ok(battery);
  assert.deepEqual([battery.w, battery.h, battery.d], [20, 7, 28]);
  assert.deepEqual(Array.from(report.batteryEnvelope.dimensionsMm), [20, 7, 28]);
  assert.equal(parts.filter((part) => /^mq1-battery-strap-/.test(part.id)).length, 2);
});

test("invalid battery envelope is ignored rather than rendered as fabricated dimensions", () => {
  const parts = api.buildParts({ batteryEnvelope: { width: 0, height: 7, depth: 28, x: 0, y: 0, z: 0 } });
  assert.equal(parts.some((part) => part.id === "mq1-battery-envelope"), false);
});

test("F411 board assembly includes four visual washers and screw heads", () => {
  const parts = api.buildParts();
  const report = api.validateParts(parts);
  assert.equal(report.flightControllerMount.standoffCount, 4);
  assert.equal(report.flightControllerMount.washerCount, 4);
  assert.equal(report.flightControllerMount.screwHeadCount, 4);
  assert.equal(parts.filter((part) => /^mq1-fc-washer-[1-4]$/.test(part.id)).length, 4);
  assert.equal(parts.filter((part) => /^mq1-fc-screw-head-[1-4]$/.test(part.id)).length, 4);
});

test("four arm-root gussets and four body transition references are included", () => {
  const parts = api.buildParts();
  assert.equal(parts.filter((part) => /^mq1-arm-root-(FL|FR|RL|RR)$/.test(part.id)).length, 4);
  assert.equal(parts.filter((part) => /^mq1-arm-fillet-(FL|FR|RL|RR)$/.test(part.id)).length, 4);
  assert.equal(new Set(parts.map((part) => part.id)).size, parts.length);
});

test("arm underside braces are present for all four arms", () => {
  const parts = api.buildParts();
  const report = api.validateParts(parts);
  assert.equal(report.armUnderbraceCount, 4);
  assert.equal(parts.filter((part) => /^mq1-arm-underbrace-(FL|FR|RL|RR)$/.test(part.id)).length, 4);
});

test("parametric battery assembly includes tray, two rails and two strap guides", () => {
  const parts = api.buildParts({ batteryEnvelope: {
    width: 20, height: 7, depth: 28, x: 0, y: 17, z: 0
  }});
  const report = api.validateParts(parts);
  assert.equal(report.batteryEnvelope.modeled, true);
  assert.equal(report.batteryEnvelope.trayCount, 1);
  assert.equal(report.batteryEnvelope.railCount, 2);
  assert.equal(report.batteryEnvelope.strapGuideCount, 2);
});

test("AIO electronic package placeholders are present and explicitly provisional", () => {
  const parts = api.buildParts();
  const report = api.validateParts(parts);
  assert.equal(report.electronicPlaceholderCount, 5);
  assert.ok(parts.filter((part) => part.id.startsWith("mq1-fc-") && part.id.endsWith("-placeholder"))
    .every((part) => /تمثيلي|تمثيل/.test(part.componentSpec)));
});

test("four motors have three visual phase leads each, routed in two segments", () => {
  const parts = api.buildParts();
  const report = api.validateParts(parts);
  assert.equal(report.motorPhaseLeadCount, 12);
  assert.equal(report.motorPhaseLeadSegmentCount, 24);
  assert.equal(parts.filter((part) => /^mq1-wire-(FL|FR|RL|RR)-[123]-(arm|center)$/.test(part.id)).length, 24);
  assert.ok(parts.filter((part) => part.id.startsWith("mq1-wire-"))
    .every((part) => /توضيحي فقط/.test(part.componentSpec)));
});
