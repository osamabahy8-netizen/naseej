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
    motorKVStatus: "unverified candidate value; not tied to a selected supplier SKU",
    motorMount: Object.freeze({
      status: "blocked",
      pattern: null,
      screw: null,
      note: "1103 is a motor size class, not a universal mounting-hole specification"
    }),
    flightController: Object.freeze({
      model: "GEPRC TAKER F411-12A-E 1~2S AIO",
      boardWidth: 30.5,
      boardDepth: 30.5,
      boardThickness: null,
      mountingPatternX: 25.5,
      mountingPatternZ: 25.5,
      mountingHole: "M2",
      weight: 4.2,
      sourceStatus: "manufacturer-published dimensions; thickness and component keep-out not yet confirmed"
    }),
    batteryEnvelope: Object.freeze({ status: "not selected", dimensionsMm: null, placementMm: null }),
    motorCount: 4,
    propellerBlades: 3,
    nominalBladeToGuardClearance: (42.5 - 40) / 2,
    nominalAdjacentGuardGap: 2 * (75 / Math.sqrt(2) / 2) - 45.5
  });

  function buildParts(options) {
    const opts = options || {};
    const frameColor = opts.frameColor || "#263342";
    const guardColor = opts.guardColor || "#1685b8";
    const metalColor = "#aeb9c5";
    const propColor = "#d8e2eb";
    const parts = [];
    const offset = SPEC.motorOffset;
    const positions = [
      { key: "FL", x: -offset, z: -offset, rotation: "CW" },
      { key: "FR", x: offset, z: -offset, rotation: "CCW" },
      { key: "RL", x: -offset, z: offset, rotation: "CCW" },
      { key: "RR", x: offset, z: offset, rotation: "CW" }
    ];
    function add(id,label,type,x,y,z,w,h,d,color,extra) {
      parts.push(Object.assign({id:"mq1-"+id,type,label,x,y,z,w,h,d,color,rx:0,ry:0,rz:0,
        material:"تصميم مبدئي",profile:"Micro Quad V1.1 — مرجع هندسي",quantity:1,
        componentSpec:"هندسة مرجعية؛ لا تعتمد للتصنيع قبل مطابقة القطع"},extra||{}));
    }
    add("body-shell","الجسم المركزي الانسيابي","micro-body",0,0,0,34,12,43,frameColor,
      {material:"مركب/بوليمر قيد الاختيار",componentSpec:"غلاف مرجعي؛ أبعاد لوحة F4 والبطارية لم تثبت"});
    add("body-top","غطاء الجسم العلوي","micro-body",0,7,0,30,3,38,"#34485b",
      {material:"غطاء قابل للفك",componentSpec:"غطاء بصري؛ نقاط التثبيت غير محددة"});
    // Flight-controller envelope and standoff layout. PCB thickness remains provisional.
    add("fc-pcb","لوحة الطيران GEPRC F411 AIO","box",0,8.5,0,30.5,1.6,30.5,"#176b58",
      {material:"PCB — envelope reference",profile:"30.5 x 30.5 mm; 25.5 x 25.5 mm M2 pattern",
       componentSpec:"المسقط والأبعاد الخارجية حسب بيانات الشركة؛ سماكة 1.6 مم افتراض تمثيلي يحتاج تأكيد"});
    const fcHalfPattern=SPEC.flightController.mountingPatternX/2;
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach((v,i)=>{
      add("fc-standoff-"+(i+1),"عمود تثبيت لوحة F4 "+(i+1),"cylinder",
        v[0]*fcHalfPattern,6.8,v[1]*fcHalfPattern,3.2,3.4,3.2,"#c4a76c",
        {material:"عمود تثبيت — مرجع",profile:"مركز إلى مركز 25.5 مم",
         componentSpec:"قطر العمود وارتفاعه ومسمار M2 افتراضات تصميمية؛ يلزم مطابقة العتاد الفعلي"});
    });
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach((v,i)=>{
      add("fc-washer-"+(i+1),"حلقة تثبيت لوحة F4 "+(i+1),"torus",
        v[0]*fcHalfPattern,9.45,v[1]*fcHalfPattern,4.4,.7,4.4,"#d4b477",
        {material:"حلقة معدنية — تمثيل بصري",componentSpec:"فتحة الحلقة وقطرها افتراضيان؛ لا تمثل مسمارًا معتمدًا"});
      add("fc-screw-head-"+(i+1),"رأس مسمار لوحة F4 "+(i+1),"cylinder",
        v[0]*fcHalfPattern,10.05,v[1]*fcHalfPattern,2.8,1.1,2.8,"#aeb9c5",
        {material:"معدن — تمثيل بصري",componentSpec:"رأس M2 تمثيلي؛ الطول ونوع الرأس غير محددين"});
    });
    // Electronic package placeholders on the AIO board; visual locations only.
    add("fc-mcu-placeholder","معالج لوحة الطيران — موضع تمثيلي","box",-4,10.0,-3,8,1.2,8,"#252d36",{material:"مكوّن إلكتروني — تمثيل بصري",componentSpec:"موضع وحجم تمثيلي؛ لا يحدد رقم الشريحة أو اتجاهها الفعلي"});
    add("fc-gyro-placeholder","حساس IMU — موضع تمثيلي","box",5,10.0,2,5,1.0,5,"#303943",{material:"مكوّن إلكتروني — تمثيل بصري",componentSpec:"موضع وحجم تمثيلي؛ راجع مخطط اللوحة الفعلي"});
    add("fc-power-placeholder","قسم تنظيم الطاقة — موضع تمثيلي","box",3,10.0,-8,7,1.1,4,"#3b454e",{material:"مكوّن إلكتروني — تمثيل بصري",componentSpec:"تمثيل لمكونات الطاقة على لوحة AIO؛ ليس توزيعًا موثقًا"});
    add("fc-usb-placeholder","موصل USB — اتجاه تمثيلي","box",0,9.2,-16,8,3.2,4,"#aeb9c5",{material:"موصل — تمثيل بصري",componentSpec:"موضع واتجاه تمثيلي يحتاجان مطابقة صورة/رسم اللوحة الفعلية"});
    add("fc-power-connector-placeholder","موصل طاقة AIO — تمثيل بصري","box",0,8.2,17,7,3.5,5,"#d4b477",{material:"موصل — تمثيل بصري",componentSpec:"نوع الموصل وموقعه غير مؤكدين؛ هذا موضع تمثيلي ولا يعتمد للتوصيل"});
    // Three phase leads per motor, shown as two axis-aligned visual segments.
    const phaseColors=["#d94b4b","#e0bd45","#4b9bd1"];
    positions.forEach((p) => {
      phaseColors.forEach((color, phaseIndex) => {
        const lane=(phaseIndex-1)*1.15;
        const y=6.0 + phaseIndex*.55;
        add("wire-"+p.key+"-"+(phaseIndex+1)+"-arm","سلك محرك "+p.key+" — مسار بصري "+(phaseIndex+1),"box",(p.x+lane)/2,y,p.z+lane,Math.abs(p.x-lane)+1,.85,.85,color,{material:"سلك مرن — تمثيل بصري",componentSpec:"مسار توضيحي فقط؛ لا يحدد ترتيب الأطوار أو طول/مقطع السلك"});
        add("wire-"+p.key+"-"+(phaseIndex+1)+"-center","امتداد سلك محرك "+p.key+" إلى لوحة AIO","box",lane,y,(p.z+lane)/2,.85,.85,Math.abs(p.z+lane)+1,color,{material:"سلك مرن — تمثيل بصري",componentSpec:"مسار توضيحي فقط؛ يلزم مخطط توصيل اللوحة الفعلي"});
      });
    });
    ["#d94b4b","#252d36"].forEach((color,i)=>add("power-lead-"+(i+1),"سلك طاقة تمثيلي "+(i+1),"box",(i?1:-1)*1.2,7.2,19,1,1,9,color,{material:"سلك طاقة — تمثيل بصري",componentSpec:"لا يمثل قطبية/موصلًا معتمدًا؛ البطارية غير مختارة"}));
    add("power-connector-end","موصل البطارية — تمثيل غير محدد","box",0,7.2,24,5,3,4,"#d4b477",{material:"موصل — تمثيل بصري",componentSpec:"نوع الموصل والقطبية ومقاسه غير محددين؛ لا يوصل ببطارية فعلية"});
    const battery = opts.batteryEnvelope;
    const validBatteryEnvelope = battery &&
      [battery.width,battery.height,battery.depth,battery.x,battery.y,battery.z].every(Number.isFinite) &&
      battery.width > 0 && battery.height > 0 && battery.depth > 0;
    if (validBatteryEnvelope) {
      add("battery-envelope", "غلاف أبعاد البطارية — قابل للتعديل", "box",
        battery.x, battery.y, battery.z, battery.width, battery.height, battery.depth, "#d49a35",
        { material: "كتلة مرجعية شفافة/تمثيلية", profile: "Battery envelope supplied by caller in mm",
          componentSpec: "أبعاد وموضع أدخلهما المستخدم؛ لا يمثلان بطارية مختارة أو مثبتة" });
      add("battery-strap-front", "مجرى سير تثبيت البطارية الأمامي", "box",
        battery.x, battery.y + battery.height / 2 + 1, battery.z - battery.depth * .28,
        battery.width + 4, 1.5, 2, "#c4a76c",
        { componentSpec: "مجرى بصري قابل للتعديل؛ لم يعتمد ميكانيكيًا" });
      add("battery-strap-rear", "مجرى سير تثبيت البطارية الخلفي", "box",
        battery.x, battery.y + battery.height / 2 + 1, battery.z + battery.depth * .28,
        battery.width + 4, 1.5, 2, "#c4a76c",
        { componentSpec: "مجرى بصري قابل للتعديل؛ لم يعتمد ميكانيكيًا" });
      add("battery-tray", "صينية دعم البطارية", "box",
        battery.x, battery.y - battery.height / 2 - 1.1, battery.z,
        battery.width + 5, 1.6, battery.depth + 5, "#52677b",
        { componentSpec: "صينية بارامترية مبنية على غلاف البطارية المدخل؛ يلزم فحص خلوصها من لوحة الطيران والجسم" });
      [-1,1].forEach((side)=>{
        add("battery-rail-"+(side<0?"left":"right"), "حاجز جانبي لصينية البطارية", "box",
          battery.x + side*(battery.width/2 + 1.5),
          battery.y - battery.height/2 + 1,
          battery.z,
          1.5, battery.height + 2, battery.depth + 5, "#40566b",
          { componentSpec: "حاجز جانبي بارامتري؛ الأبعاد والسماحات تحتاج تحققًا ماديًا" });
      });
    }
    positions.forEach(p=>{
      const angle=Math.atan2(p.z,p.x)*180/Math.PI;
      add("arm-"+p.key,"ذراع انسيابي "+p.key,"micro-arm",p.x*.50,-1.5,p.z*.50,43,5.5,8,frameColor,
        {ry:-angle,material:"مادة إنشائية قيد الاختيار",componentSpec:"ذراع متدرج بصريًا؛ يحتاج تحليل إجهاد"});
      add("arm-root-"+p.key,"وصلة تقوية الذراع "+p.key,"micro-arm",p.x*.23,1.0,p.z*.23,23,4.2,12,"#40566b",
        {ry:-angle,material:"دعامة مطبوعة/مركبة قيد الاختيار",componentSpec:"دعامة جذرية عريضة مرئية؛ السمك ونصف قطر الانتقال يحتاجان مراجعة إنشائية"});
      add("arm-fillet-"+p.key,"انتقال مقوس بين الذراع والجسم "+p.key,"micro-body",p.x*.16,0,p.z*.16,16,5,13,"#35495d",
        {ry:-angle,componentSpec:"كتلة انتقال مرئية لتوضيح اتصال الذراع؛ ليست تحليل إجهاد أو شكل تصنيع نهائي"});
      add("arm-underbrace-"+p.key,"دعامة سفلية للذراع "+p.key,"box",
        p.x*.43,-4.1,p.z*.43,27,1.8,7,"#40566b",
        {ry:-angle,componentSpec:"دعامة سفلية مرئية لتقوية التمثيل الهندسي؛ السمك وطريقة الربط غير معتمدين إنشائيًا"});
    });
    positions.forEach(p=>{
      const k=p.key;
      add("motor-pad-"+k,"قاعدة محرك "+k,"cylinder",p.x,.5,p.z,15,3,15,"#52677b",
        {material:"قاعدة إنشائية",componentSpec:"قرص قاعدة دون ثقوب؛ نمط مسامير 1103 غير مؤكد"});
      add("motor-"+k,"محرك 1103 "+k,"cylinder",p.x,3,p.z,11,14,11,metalColor,
        {material:"محرك بدون فرش",profile:"1103 / 11000KV — افتراض سابق غير مثبت",
         componentSpec:"مجسم تمثيلي وليس أبعاد محرك مورد محدد"});
      add("duct-"+k,"حلقة حماية "+k,"torus",p.x,17.75,p.z,SPEC.ductOuterDiameter,SPEC.ductWall,SPEC.ductOuterDiameter,guardColor,
        {material:"بوليمر مرن غير معتمد",componentSpec:"حلقة مرجعية؛ الخلوص الشعاعي النظري 1.25 مم قبل السماحات"});
      add("prop-hub-"+k,"مركز المروحة "+k,"cylinder",p.x,17.6,p.z,4,1.4,4,metalColor,
        {material:"مروحة مركبة",profile:"40 مم — مرجع غير مؤكد",componentSpec:"المحور وفتحة التثبيت غير معتمدين"});
      for(let b=0;b<3;b++)add("prop-"+k+"-"+(b+1),"شفرة مروحة ثلاثية "+k+" — "+(b+1),
        "micro-blade",p.x,18.3,p.z,40,1.1,40,propColor,
        {ry:b*120,material:"بوليمر مروحة",profile:"ثلاثي الشفرات — مستوحى بصريًا من الصور",
         componentSpec:"مخطط مبسط؛ ليس مقطعًا هوائيًا ولا نموذج دفع معتمدًا"});
    });
    add("skid-left","قاعدة هبوط يسار","box",0,-7,-13,28,2,3,frameColor);
    add("skid-right","قاعدة هبوط يمين","box",0,-7,13,28,2,3,frameColor);
    return parts;
  }

  function validateParts(parts) {
    const list = Array.isArray(parts) ? parts : [];
    const count = (prefix) => list.filter((part) => part.id.indexOf("mq1-" + prefix) === 0).length;
    return {
      partCount: list.length,
      motorCount: list.filter((part) => /^mq1-motor-(FL|FR|RL|RR)$/.test(part.id)).length,
      ductCount: list.filter((part) => /^mq1-duct-(FL|FR|RL|RR)$/.test(part.id)).length,
      propellerBladeCount: list.filter((part) => /^mq1-prop-(FL|FR|RL|RR)-[123]$/.test(part.id)).length,
      uniqueIds: new Set(list.map((part) => part.id)).size === list.length,
      units: SPEC.units,
      diagonalMotorSpacing: SPEC.diagonalMotorSpacing,
      nominalBladeToGuardClearance: SPEC.nominalBladeToGuardClearance,
      nominalAdjacentGuardGap: SPEC.nominalAdjacentGuardGap,
      clearanceBasis: "Nominal 2D circular-envelope calculation only; excludes runout, flex, manufacturing tolerance and dynamic deflection",
      batteryEnvelope: (() => { const batteryPart = list.find((part) => part.id === "mq1-battery-envelope"); return batteryPart ? { modeled: true, dimensionsMm: [batteryPart.w, batteryPart.h, batteryPart.d], placementMm: [batteryPart.x, batteryPart.y, batteryPart.z], trayCount: list.filter((part) => part.id === "mq1-battery-tray").length, railCount: list.filter((part) => /^mq1-battery-rail-(left|right)$/.test(part.id)).length, strapGuideCount: list.filter((part) => /^mq1-battery-strap-(front|rear)$/.test(part.id)).length } : { modeled: false, status: "not selected; supply width, height, depth, x, y and z in mm" }; })(),
      flightController: Object.assign({}, SPEC.flightController),
      flightControllerFootprintFit: {
        bodyWidthMarginEachSide: (34 - SPEC.flightController.boardWidth) / 2,
        bodyDepthMarginEachEnd: (43 - SPEC.flightController.boardDepth) / 2,
        nominalFootprintFitsBody: SPEC.flightController.boardWidth <= 34 && SPEC.flightController.boardDepth <= 43,
        mountingHolesImplemented: false
      },
      armUnderbraceCount: list.filter((part) => /^mq1-arm-underbrace-(FL|FR|RL|RR)$/.test(part.id)).length,
      motorPhaseLeadSegmentCount: list.filter((part) => /^mq1-wire-(FL|FR|RL|RR)-[123]-(arm|center)$/.test(part.id)).length,
      motorPhaseLeadCount: list.filter((part) => /^mq1-wire-(FL|FR|RL|RR)-[123]-arm$/.test(part.id)).length,
      electronicPlaceholderCount: list.filter((part) => /^mq1-fc-(mcu|gyro|power|usb|power-connector)-placeholder$/.test(part.id)).length,
      motorMountStatus: SPEC.motorMount.status,
      flightControllerMount: {
        modeled: true,
        boardEnvelopeMm: [SPEC.flightController.boardWidth, 1.6, SPEC.flightController.boardDepth],
        mountingPatternMm: [SPEC.flightController.mountingPatternX, SPEC.flightController.mountingPatternZ],
        standoffCount: list.filter((part) => /^mq1-fc-standoff-[1-4]$/.test(part.id)).length,
        washerCount: list.filter((part) => /^mq1-fc-washer-[1-4]$/.test(part.id)).length,
        screwHeadCount: list.filter((part) => /^mq1-fc-screw-head-[1-4]$/.test(part.id)).length,
        hardwareStatus: "provisional; confirm PCB thickness, actual M2 hardware and connector clearance"
      }
    };
  }

  root.NaseejMicroQuadV1 = Object.freeze({ SPEC, buildParts, validateParts });
})(typeof window !== "undefined" ? window : globalThis);
