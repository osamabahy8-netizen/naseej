(function (root) {
  "use strict";

  const SPEC = Object.freeze({
    id: "micro-quad-v1",
    units: "mm",
    diagonalMotorSpacing: 75,
    motorOffset: 75 / Math.sqrt(2) / 2,
    propellerDiameter: 40,
    ductInnerDiameter: 42.5,
    ductOuterDiameter: 45.5,
    ductWall: 1.5,
    motor: "1103",
    motorKV: 11000,
    motorCount: 4,
    propellerBlades: 4
  });

  function buildParts(options) {
    const opts = options || {};
    const frameColor = opts.frameColor || "#263342";
    const guardColor = opts.guardColor || "#1685b8";
    const motorColor = "#aeb9c5";
    const propColor = "#202a36";
    const parts = [];
    const offset = SPEC.motorOffset;
    const positions = [
      { key: "FL", x: -offset, z: -offset, rotation: "CW" },
      { key: "FR", x: offset, z: -offset, rotation: "CCW" },
      { key: "RL", x: -offset, z: offset, rotation: "CCW" },
      { key: "RR", x: offset, z: offset, rotation: "CW" }
    ];

    function add(id, label, type, x, y, z, w, h, d, color, extra) {
      parts.push(Object.assign({
        id: "mq1-" + id, type, label, x, y, z, w, h, d, color,
        rx: 0, ry: 0, rz: 0, material: "تصميم مبدئي",
        profile: "Micro Quad V1 — هندسة مرجعية",
        quantity: 1, componentSpec: "هندسة أولية؛ يلزم تحقق الأبعاد الفعلية"
      }, extra || {}));
    }

    // Central plate and diagonal arms.
    add("frame-center", "لوح الإطار المركزي", "box", 0, 0, 0, 34, 3, 34, frameColor,
      { material: "لوح مركب — اختيار المادة لاحقًا", componentSpec: "لوح مركزي؛ السمك والفتحات يحتاجان مراجعة تصنيع" });

    positions.forEach((p) => {
      const angle = Math.atan2(p.z, p.x) * 180 / Math.PI;
      add("arm-" + p.key, "ذراع " + p.key, "box",
        p.x * 0.48, 1.5, p.z * 0.48, 39, 3, 6, frameColor,
        { ry: -angle, material: "مادة الإطار قيد الاختيار", componentSpec: "ذراع قطري؛ لا يمثل تحليل إجهاد" });
    });

    positions.forEach((p) => {
      const key = p.key;
      // Duct is a true ring in the Three.js viewer, not a solid cylinder.
      add("duct-" + key, "مجرى حماية " + key, "torus",
        p.x, 17.75, p.z, SPEC.ductOuterDiameter, SPEC.ductWall, SPEC.ductOuterDiameter, guardColor,
        { material: "بوليمر مرن — غير معتمد", componentSpec: "حلقة حماية؛ القطر الداخلي الاسمي 42.5 مم" });

      add("motor-" + key, "محرك 1103 " + key, "cylinder",
        p.x, 3, p.z, 11, 14, 11, motorColor,
        { material: "محرك بدون فرش", profile: "1103 / 11000KV — مرجع مبدئي",
          componentSpec: "قاعدة التثبيت ونمط المسامير لم يتم تمثيلهما قبل تأكيد نسخة المحرك" });

      add("prop-hub-" + key, "مركز المروحة " + key, "cylinder",
        p.x, 17.4, p.z, 4, 1.4, 4, motorColor,
        { material: "مروحة مركبة", profile: "40 مم / أربع شفرات", componentSpec: "فتحة محور 1.5 مم تحتاج تحققًا من نسخة المروحة" });

      for (let blade = 0; blade < 4; blade++) {
        const angle = blade * 90;
        const rad = angle * Math.PI / 180;
        const radius = 10;
        add("prop-" + key + "-" + (blade + 1), "شفرة مروحة " + key + " — " + (blade + 1),
          "box",
          p.x + Math.cos(rad) * radius, 18.1, p.z + Math.sin(rad) * radius,
          19, 1.1, 3.2, propColor,
          { ry: -angle, material: "مروحة مركبة", profile: "40 مم / 4 شفرات",
            componentSpec: "شكل شفرة مبسط للعرض؛ ليس ملفًا هوائيًا أو نموذج دفع معتمدًا" });
      }
    });

    // Lightweight landing skids; electronics intentionally deferred.
    add("skid-left", "قاعدة هبوط يسار", "box", 0, -5, -12, 27, 2, 3, frameColor);
    add("skid-right", "قاعدة هبوط يمين", "box", 0, -5, 12, 27, 2, 3, frameColor);

    return parts;
  }

  function validateParts(parts) {
    const list = Array.isArray(parts) ? parts : [];
    const count = (prefix) => list.filter((part) => part.id.indexOf("mq1-" + prefix) === 0).length;
    return {
      partCount: list.length,
      motorCount: count("motor-"),
      ductCount: count("duct-"),
      propellerBladeCount: list.filter((part) => part.id.indexOf("mq1-prop-") === 0 && part.id.indexOf("mq1-prop-hub-") !== 0).length,
      uniqueIds: new Set(list.map((part) => part.id)).size === list.length,
      units: SPEC.units,
      diagonalMotorSpacing: SPEC.diagonalMotorSpacing
    };
  }

  root.NaseejMicroQuadV1 = Object.freeze({ SPEC, buildParts, validateParts });
})(typeof window !== "undefined" ? window : globalThis);
