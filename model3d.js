"use strict";
(function(){
  const api={available:false,canvas:null,renderer:null,scene:null,camera:null,root:null,raycaster:null,pointer:null,meshes:[],externalRoot:null,externalMeshes:[],target:null,lastState:null,bounds:null,objectCenter:null,maxDim:600};
  if(typeof THREE==="undefined"||!THREE.WebGLRenderer){window.Naseej3D=api;return;}
  function makeMaterial(color,selected){
    return new THREE.MeshStandardMaterial({color:color||"#c49a55",metalness:.58,roughness:.27,emissive:selected?new THREE.Color("#123c58"):new THREE.Color("#000000"),emissiveIntensity:selected ? .55 : 0});
  }
  function applyBlueprintMesh(mesh){
    if(!mesh||!mesh.isMesh||!mesh.geometry||mesh.userData.blueprintOverlay)return;
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    materials.forEach(material=>{
      if(!material)return;
      material.transparent=true;
      material.opacity=Math.min(Number.isFinite(material.opacity)?material.opacity:1,.18);
      material.depthWrite=false;
      material.needsUpdate=true;
    });
    mesh.renderOrder=1;
    const wireGeometry=new THREE.WireframeGeometry(mesh.geometry);
    const wireMaterial=new THREE.LineBasicMaterial({color:"#42cfff",transparent:true,opacity:.78,depthTest:true,depthWrite:false,toneMapped:false});
    const wire=new THREE.LineSegments(wireGeometry,wireMaterial);
    wire.name="NaseejBlueprintWireframe";
    wire.scale.setScalar(1.0015);
    wire.renderOrder=2;
    wire.raycast=()=>{};
    mesh.add(wire);
    mesh.userData.blueprintOverlay=true;
  }
  function clearGroup(group){
    while(group.children.length){
      const child=group.children[group.children.length-1];
      group.remove(child);
      child.traverse?.(node=>{if(node.geometry)node.geometry.dispose();if(node.material){if(Array.isArray(node.material))node.material.forEach(m=>m.dispose());else node.material.dispose();}});
    }
  }
  function init(canvas){
    try{
      api.canvas=canvas;
      const mobile=window.matchMedia&&window.matchMedia("(max-width: 900px)").matches;
      api.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance",depth:true,stencil:false});
      api.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1.75:2));
      api.renderer.setClearColor("#07111e",1);
      api.renderer.outputColorSpace=THREE.SRGBColorSpace;
      api.renderer.toneMapping=THREE.ACESFilmicToneMapping;
      api.renderer.toneMappingExposure=1.15;
      api.scene=new THREE.Scene();
      api.scene.background=new THREE.Color("#07111e");
      api.scene.fog=new THREE.Fog("#07111e",5000,18000);
      api.camera=new THREE.PerspectiveCamera(38,1,1,50000);
      api.target=new THREE.Vector3();
      api.root=new THREE.Group();api.scene.add(api.root);api.externalRoot=new THREE.Group();api.scene.add(api.externalRoot);
      api.raycaster=new THREE.Raycaster();api.pointer=new THREE.Vector2();
      api.scene.add(new THREE.HemisphereLight("#d9ecff","#182638",2.0));
      const key=new THREE.DirectionalLight("#fff0d4",3.2);key.position.set(1800,2600,1800);api.scene.add(key);
      const fill=new THREE.DirectionalLight("#5bbcff",1.8);fill.position.set(-1800,900,-1200);api.scene.add(fill);
      const rim=new THREE.PointLight("#238bd1",900000,9000);rim.position.set(0,1200,-1600);api.scene.add(rim);
      const grid=new THREE.GridHelper(8000,32,"#4c9bd4","#31516f");grid.position.y=-1;grid.material.transparent=true;grid.material.opacity=.28;api.scene.add(grid);
      const axes=new THREE.AxesHelper(1100);axes.position.set(0,2,0);api.scene.add(axes);
      api.available=true;
      const resize=()=>{if(!api.renderer||!api.canvas)return;const rect=api.canvas.getBoundingClientRect();const w=Math.max(1,rect.width),h=Math.max(1,rect.height);api.renderer.setSize(w,h,false);api.camera.aspect=w/h;api.camera.updateProjectionMatrix();if(api.lastState)render(api.lastState);};
      if(typeof ResizeObserver!=="undefined"){api.resizeObserver=new ResizeObserver(resize);api.resizeObserver.observe(canvas);}else window.addEventListener("resize",resize);
      resize();
      return true;
    }catch(error){console.warn("Naseej 3D renderer unavailable; using the drawing fallback.",error);api.available=false;return false;}
  }

  function roundedPlanform(width,depth,corner){
    const s=new THREE.Shape(),x=width/2,z=depth/2,r=Math.min(corner,x,z);
    s.moveTo(-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);
    s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z);s.lineTo(-x+r,z);
    s.quadraticCurveTo(-x,z,-x,z-r);s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);
    return s;
  }
  function extrudedPlanform(width,depth,thickness,sweep=0){
    const s=new THREE.Shape(),x=width/2,z=depth/2;
    s.moveTo(-x*.82,-z);s.lineTo(x*.82,-z);s.lineTo(x-sweep,z*.72);s.lineTo(-x+sweep,z*.72);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(2,thickness),bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:Math.min(4,thickness*.16),bevelThickness:Math.min(3,thickness*.14),curveSegments:10});
    g.translate(0,0,-thickness/2);g.rotateX(Math.PI/2);g.computeVertexNormals();return g;
  }
  function roundedBodyGeometry(width,depth,height){
    const g=new THREE.ExtrudeGeometry(roundedPlanform(width,depth,Math.min(width,depth)*.13),{depth:height,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:Math.min(12,height*.12),bevelThickness:Math.min(8,height*.1),curveSegments:12});
    g.translate(0,0,-height/2);g.rotateX(Math.PI/2);g.computeVertexNormals();return g;
  }
  function partMaterial(color,metalness=.45,roughness=.3,transparent=false,opacity=1){
    return new THREE.MeshStandardMaterial({color,metalness,roughness,transparent,opacity});
  }
  function vehicleLoftGeometry(width,length,height,stations){
    const vertices=[],indices=[],segments=32;
    stations.forEach(([t,scale,roof],ring)=>{
      const z=(t-.5)*length;
      for(let j=0;j<segments;j++){
        const a=j/segments*Math.PI*2, c=Math.cos(a), sn=Math.sin(a);
        const halfW=width*.5*scale;
        const y=height*.5+(sn>=0?sn*(height*.5*roof):sn*(height*.5));
        vertices.push(c*halfW,y,z);
      }
      if(ring>0){const prev=(ring-1)*segments,cur=ring*segments;for(let j=0;j<segments;j++){const n=(j+1)%segments;indices.push(prev+j,cur+j,cur+n,prev+j,cur+n,prev+n);}}
    });
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
  }
  function hollowRectangularTubeGeometry(width,depth,length,wall){
    const w=Math.max(4,width),d=Math.max(4,depth),t=Math.max(.8,Math.min(Math.min(w,d)*.2,wall));
    const shape=new THREE.Shape();
    shape.moveTo(-w/2,-d/2);shape.lineTo(w/2,-d/2);shape.lineTo(w/2,d/2);shape.lineTo(-w/2,d/2);shape.closePath();
    const hole=new THREE.Path();
    hole.moveTo(-w/2+t,-d/2+t);hole.lineTo(-w/2+t,d/2-t);hole.lineTo(w/2-t,d/2-t);hole.lineTo(w/2-t,-d/2+t);hole.closePath();
    shape.holes.push(hole);
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:Math.max(2,length),bevelEnabled:false,curveSegments:1});
    geometry.translate(0,0,-Math.max(2,length)/2);
    return geometry;
  }
  function orientTubeAlongLongestAxis(geometry,w,h,d){
    if(h>=w&&h>=d)geometry.rotateX(-Math.PI/2);
    else if(w>=h&&w>=d)geometry.applyMatrix4(new THREE.Matrix4().set(0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1));
    return geometry;
  }
  function perforatedGondolaUprightGeometry(width,height,depth,slotPitch=50){
    const faceT=Math.max(2,Math.min(3,width*.08)),sideT=Math.max(2,Math.min(3,depth*.08));
    const faceW=width-sideT*2;
    const shape=new THREE.Shape();
    shape.moveTo(-faceW/2,0);shape.lineTo(faceW/2,0);shape.lineTo(faceW/2,height);shape.lineTo(-faceW/2,height);shape.closePath();
    const slotW=Math.max(5,width*.22),slotH=Math.max(16,height*.014);
    for(let y=slotPitch/2;y<height-slotH/2;y+=slotPitch){
      const hole=new THREE.Path();
      hole.moveTo(-slotW/2,y-slotH/2);hole.lineTo(slotW/2,y-slotH/2);hole.lineTo(slotW/2,y+slotH/2);hole.lineTo(-slotW/2,y+slotH/2);hole.closePath();
      shape.holes.push(hole);
    }
    const face=new THREE.ExtrudeGeometry(shape,{depth:faceT,bevelEnabled:false,curveSegments:1});
    face.translate(0,0,-depth/2);
    const sideA=new THREE.BoxGeometry(sideT,height,depth);
    const sideB=new THREE.BoxGeometry(sideT,height,depth);
    const back=new THREE.BoxGeometry(faceW,height,faceT);
    return {face,sideA,sideB,back,sideT,faceT};
  }
  function addGondolaHookGeometry(add,w,h,d,x,y,z,material){
    const radius=Math.max(8,h*.38),rod=Math.max(3,Math.min(w,h)*.16);
    const pts=[new THREE.Vector3(0,0,0),new THREE.Vector3(0,-h*.2,0),new THREE.Vector3(0,-h*.62,0),new THREE.Vector3(0,-h*.86,d*.18),new THREE.Vector3(0,-h*.78,d*.4)];
    const curve=new THREE.CatmullRomCurve3(pts);
    add(new THREE.TubeGeometry(curve,24,rod,8,false),material,x,y+h*.5,z);
    add(new THREE.BoxGeometry(Math.max(rod*2,w*.55),Math.max(rod*2,h*.18),Math.max(rod*2,d*.18)),material,x,y+h*.9,z-d*.1);
  }
  function roundedPanel(width,height,depth,radius){
    return new THREE.BoxGeometry(width,height,depth,2,2,1);
  }
  function addHeliPart(o,add,w,h,d,x,y,z,partMaterial){
    const label=String(o.label||"");
    const shell=partMaterial(o.color||"#176db2",.58,.24),glass=partMaterial("#79c9ef",.3,.14,true,.72),dark=partMaterial("#172737",.38,.3),metal=partMaterial("#aebdca",.88,.2),blade=partMaterial("#202b38",.62,.3);
    if(/جسم الهليكوبتر/.test(label)){
      const hull=vehicleLoftGeometry(w,d,h,[[0,.12,.2],[.1,.62,.72],[.28,.92,.94],[.5,1,1],[.76,.9,.92],[.92,.62,.7],[1,.08,.12]]);
      add(hull,shell,x,y,z);
      add(new THREE.SphereGeometry(h*.39,28,18),glass,x,y+h*.72,z-d*.16);
      add(new THREE.BoxGeometry(w*.72,h*.06,d*.32),dark,x,y+h*.17,z);
      return true;
    }
    if(/عمود الدوار/.test(label)){
      add(new THREE.CylinderGeometry(Math.max(4,w*.22),Math.max(4,w*.22),h,24),metal,x,y+h/2,z);return true;
    }
    if(/ريشة دوار/.test(label)){
      const shape=new THREE.Shape();shape.moveTo(-w/2,-d*.12);shape.quadraticCurveTo(-w*.12,-d*.22,w/2,-d*.1);shape.lineTo(w/2,d*.1);shape.quadraticCurveTo(0,d*.2,-w/2,d*.12);shape.closePath();
      const geo=new THREE.ExtrudeGeometry(shape,{depth:Math.max(4,h),bevelEnabled:true,bevelSegments:2,bevelSize:2,bevelThickness:2});geo.translate(0,0,-Math.max(4,h)/2);add(geo,blade,x,y+h/2,z);return true;
    }
    if(/ذراع ذيل/.test(label)){
      add(new THREE.CylinderGeometry(Math.max(8,h*.42),Math.max(10,h*.62),w,20),shell,x,y+h/2,z,Math.PI/2,0,0);return true;
    }
    if(/دوار ذيل/.test(label)){
      add(new THREE.CylinderGeometry(Math.max(5,h*.55),Math.max(5,h*.55),d,20),metal,x,y+h/2,z,0,0,Math.PI/2);
      for(let n=0;n<4;n++){const angle=n*Math.PI/2;add(new THREE.BoxGeometry(w*.42,Math.max(4,h*.22),Math.max(4,d*.18)),blade,x+Math.cos(angle)*w*.2,y+h/2+Math.sin(angle)*h*.2,z,0,0,angle);}
      return true;
    }
    return false;
  }
  function sideSignForGondola(z){return z<0?-1:1;}\n  function buildPart(o){
    const group=new THREE.Group(),label=String(o.label||""),profile=String(o.profile||"");
    const w=Math.max(2,Number(o.w)||20),h=Math.max(2,Number(o.h)||20),d=Math.max(2,Number(o.d)||20);
    const x=Number(o.x)||0,y=Number(o.y)||0,z=Number(o.z)||0;
    const car=/(سيارة|بودي|هيكل خارجي|شاسيه|دريفت|إطار|عجلة)/.test(label);
    const plane=/(طائرة|جناح|ذيل أفقي|ذيل رأسي|جسم الطائرة|مروحة أمامية|مروحة دافعة)/.test(label);
    const body=/بودي|هيكل خارجي/.test(label)&&car;
    const chassis=/شاسيه|قاعدة شاسيه/.test(label)&&car;
    const tire=/(عجلة|إطار|إطارات)/.test(label)&&car;
    const fuselage=/جسم الطائرة/.test(label);
    const wing=/جناح/.test(label)||/ذيل أفقي/.test(label);
    const fin=/ذيل رأسي/.test(label);
    const prop=/مروحة/.test(label)&&plane;\n    const gondolaPost=/قائم مثقب/.test(profile)||/قائم مثقب/.test(label);\n    const gondolaShelf=/رف سوبر ماركت|رف أمامي|رف خلفي/.test(label);\n    const gondolaBracket=/حامل رف جندولا/.test(label);\n    const gondolaHook=/خطاف جندولا/.test(profile)||/خطاف جندولا/.test(label);
    const add=(geometry,material,px=x,py=y+h/2,pz=z,rx=0,ry=0,rz=0)=>{
      const mesh=new THREE.Mesh(geometry,material);mesh.position.set(px,py,pz);mesh.rotation.set(rx,ry,rz);
      mesh.userData.objectId=o.id;mesh.castShadow=true;mesh.receiveShadow=true;applyBlueprintMesh(mesh);group.add(mesh);api.meshes.push(mesh);return mesh;
    };
    if(gondolaBracket){
      const steel=partMaterial(o.color||"#aeb8c2",.74,.28);
      add(new THREE.BoxGeometry(w,h*.72,Math.max(3,d*.08)),steel,x,y+h*.25,z);
      add(new THREE.BoxGeometry(w*.62,Math.max(4,h*.18),d),steel,x,y+h*.48,z,sideSignForGondola(z)*-.28,0,0);
      add(new THREE.BoxGeometry(w*1.25,Math.max(4,h*.12),Math.max(5,d*.14)),steel,x,y+h*.88,z+d*.42);
    }else if(gondolaPost){
      const g=perforatedGondolaUprightGeometry(w,h,d,Math.max(35,Number(o.slotPitch)||50));
      const steel=partMaterial(o.color||"#aeb8c2",.72,.28);
      add(g.face,steel,x,y,z);
      add(g.sideA,steel,x-w/2+g.sideT/2,y+h/2,z);
      add(g.sideB,steel,x+w/2-g.sideT/2,y+h/2,z);
      add(g.back,steel,x,y+h/2,z+d/2-g.faceT/2);
    }else if(gondolaShelf){
      const steel=partMaterial(o.color||"#aeb8c2",.7,.3);
      add(new THREE.BoxGeometry(w,Math.max(2,h*.72),d),steel,x,y+h*.36,z);
      add(new THREE.BoxGeometry(w,Math.max(5,h*.5),Math.max(3,d*.045)),steel,x,y+h*.72,z+d*.48);
      add(new THREE.BoxGeometry(w,Math.max(3,h*.28),Math.max(3,d*.035)),steel,x,y+h*.12,z-d*.48);
      add(new THREE.BoxGeometry(w*.88,Math.max(3,h*.3),Math.max(3,d*.035)),steel,x,y+h*.18,z-d*.38);
    }else if(gondolaHook){
      addGondolaHookGeometry(add,w,h,d,x,y,z,partMaterial("#d94848",.55,.28));
    }else if(/هليكوبتر|دوار|ريشة دوار|عمود الدوار|ذراع ذيل/.test(label)&&addHeliPart(o,add,w,h,d,x,y,z,partMaterial)){}else if(fuselage){
      const length=Math.max(w,d),radius=Math.max(8,Math.min(h,d)*.48);
      const points=[new THREE.Vector2(2,-length/2),new THREE.Vector2(radius*.42,-length*.44),new THREE.Vector2(radius*.82,-length*.30),new THREE.Vector2(radius,-length*.08),new THREE.Vector2(radius*.94,length*.22),new THREE.Vector2(radius*.62,length*.40),new THREE.Vector2(2,length/2)];
      const g=new THREE.LatheGeometry(points,32);g.rotateX(Math.PI/2);
      add(g,partMaterial(o.color||"#e7edf2",.18,.48));
      const canopy=new THREE.SphereGeometry(radius*.62,24,12,0,Math.PI*2,0,Math.PI*.5);
      canopy.scale(.9,.55,Math.max(1,length*.19/radius));add(canopy,partMaterial("#3c7898",.32,.2,.25,.88),x,y+h*.78,z-length*.08);
    }else if(wing){
      add(extrudedPlanform(w,d,h,Math.min(w*.12,d*.28)),partMaterial(o.color||"#e7edf2",.16,.42));
      if(/جناح/.test(label)){
        const ribMat=partMaterial("#b8c7d3",.12,.6);
        for(let n=-2;n<=2;n++)add(new THREE.BoxGeometry(Math.max(2,w*.006),Math.max(2,h*.22),Math.max(3,d*.78)),ribMat,x+n*w*.16,y+h*.53,z);
        // Separate trailing-edge control surface; derived from the wing envelope, not a flight-control specification.
        const controlChord=Math.max(4,d*.17),controlSpan=w*.72;
        add(new THREE.BoxGeometry(controlSpan,Math.max(2,h*.28),controlChord),partMaterial("#91a9bb",.32,.38),x,y+h*.52,z+d*.37);
        const hinge=partMaterial("#263b4d",.45,.32);
        add(new THREE.BoxGeometry(controlSpan,Math.max(1,h*.08),Math.max(1,d*.012)),hinge,x,y+h*.53,z+d*.275);
      }
    }else if(fin){
      const s=new THREE.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w*.38,-h/2);s.lineTo(w*.18,h*.48);s.lineTo(-w*.12,h/2);s.closePath();
      const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:2,bevelSize:2,bevelThickness:2});g.translate(0,0,-d/2);
      add(g,partMaterial(o.color||"#e7edf2",.15,.42));
    }else if(prop){
      const hub=add(new THREE.CylinderGeometry(Math.max(4,h*.55),Math.max(4,h*.55),d,24),partMaterial("#aeb9c5",.72,.22),x,y+h/2,z);
      const bladeMat=partMaterial("#202a36",.35,.25);
      for(let n=0;n<2;n++){const blade=new THREE.BoxGeometry(Math.max(4,w*.46),Math.max(3,h*.32),Math.max(5,d*.22));add(blade,bladeMat,x+(n===0?-w*.23:w*.23),y+h/2,z,0,0,n===0?-.18:.18);}
    }else if(chassis){
      // Ladder-frame chassis assembled from distinct rails and crossmembers.
      const railW=Math.max(10,w*.075),railH=Math.max(6,h*.58),railLength=d*.88;
      const railMat=partMaterial("#536779",.78,.3),crossMat=partMaterial("#71879a",.82,.27),plateMat=partMaterial("#8b9baa",.68,.34);
      for(const side of [-1,1]){
        add(new THREE.BoxGeometry(railW,railH,railLength),railMat,x+side*w*.39,y+h*.43,z);
        // Four raised suspension mounting pedestals; their hole pattern remains undefined.
        for(const axleZ of [-d*.34,d*.34]){
          add(new THREE.BoxGeometry(railW*1.35,railH*1.15,Math.max(14,d*.075)),crossMat,x+side*w*.39,y+h*.91,z+axleZ);
        }
      }
      for(const axleZ of [-d*.39,0,d*.39]){
        add(new THREE.BoxGeometry(w*.82,railH*.82,Math.max(10,d*.065)),crossMat,x,y+h*.42,z+axleZ);
      }
      add(new THREE.BoxGeometry(w*.48,Math.max(3,h*.12),d*.52),plateMat,x,y+h*.78,z);
      for(const endZ of [-1,1])for(const side of [-1,1]){
        add(new THREE.BoxGeometry(railW*1.4,railH,Math.max(10,d*.045)),railMat,x+side*w*.39,y+h*.42,z+endZ*d*.445);
      }
    }else if(body){
      let paint=o.color||"#176db2";if(paint==="#252a31")paint="#087bd2";
      const bodyMat=partMaterial(paint,.68,.2),glass=partMaterial("#78c8f4",.52,.13,true,.52),darkGlass=partMaterial("#102c43",.48,.16,.1,.94),trim=partMaterial("#111b27",.42,.28),chrome=partMaterial("#aebdca",.86,.2),lamp=partMaterial("#e9f5ff",.25,.12,true,.92),red=partMaterial("#d52e42",.3,.18);
      const lower=vehicleLoftGeometry(w,d,h,[[0,.72,.72],[.08,.9,.88],[.2,.98,.96],[.5,1,1],[.8,.98,.96],[.94,.88,.88],[1,.7,.7]]);
      add(lower,bodyMat,x,y,z);
      const cabinW=w*.67,cabinD=d*.47,cabinH=h*.57;
      const cabin=vehicleLoftGeometry(cabinW,cabinD,cabinH,[[0,.78,.7],[.12,.94,.9],[.35,1,1],[.72,.94,.98],[.9,.8,.78],[1,.68,.65]]);
      add(cabin,darkGlass,x,y+h*.48,z-d*.015);
      // Panoramic windshield and rear glass, inset against the cabin shell.
      add(new THREE.BoxGeometry(cabinW*.78,cabinH*.48,Math.max(3,d*.018)),glass,x,y+h*1.02,z-d*.17,-.18,0,0);
      add(new THREE.BoxGeometry(cabinW*.72,cabinH*.4,Math.max(3,d*.016)),glass,x,y+h*.98,z+d*.18,.18,0,0);
      // Side glazing, pillars, door seams and handles on both sides.
      for(const side of [-1,1]){
        const sx=x+side*cabinW*.49;
        add(new THREE.BoxGeometry(3,cabinH*.38,cabinD*.31),glass,sx,y+h*.99,z-d*.085,0,0,0);
        add(new THREE.BoxGeometry(3,cabinH*.38,cabinD*.27),glass,sx,y+h*.99,z+d*.105,0,0,0);
        add(new THREE.BoxGeometry(5,cabinH*.49,5),trim,x+side*cabinW*.49,y+h*.96,z,0,0,0);
        add(new THREE.BoxGeometry(2,h*.7,2),chrome,x+side*w*.495,y+h*.47,z-d*.01,0,0,.06);
        add(new THREE.BoxGeometry(4,5,d*.24),trim,x+side*w*.49,y+h*.28,z-d*.01);
        add(new THREE.BoxGeometry(w*.012,2,d*.37),trim,x+side*w*.492,y+h*.29,z+d*.015);
        // sculpted wheel-arch lips
        for(const axleZ of [-d*.34,d*.34]){
          const pts=[];for(let n=0;n<=20;n++){const a=Math.PI*(.08+n/20*.84);pts.push(new THREE.Vector3(x+side*(w*.475),y+h*.17+Math.sin(a)*h*.48,z+axleZ+Math.cos(a)*d*.105));}
          const curve=new THREE.CatmullRomCurve3(pts);add(new THREE.TubeGeometry(curve,28,Math.max(2,h*.025),8,false),bodyMat,x,y,z);
        }
        // mirror housing
        add(new THREE.SphereGeometry(Math.max(5,h*.075),16,10),bodyMat,x+side*w*.51,y+h*.78,z-d*.19);
        add(new THREE.BoxGeometry(w*.014,h*.035,Math.max(7,d*.055)),lamp,x+side*w*.503,y+h*.79,z-d*.19);
      }
      // Front fascia: grille, lower intake, chrome surround and split LED headlamps.
      add(new THREE.BoxGeometry(w*.42,h*.22,Math.max(5,d*.025)),trim,x,y+h*.34,z-d*.492);
      add(new THREE.BoxGeometry(w*.32,h*.12,Math.max(3,d*.012)),chrome,x,y+h*.35,z-d*.507);
      for(let n=0;n<5;n++)add(new THREE.BoxGeometry(w*.27,h*.012,2),chrome,x,y+h*(.30+n*.022),z-d*.515);
      for(const side of [-1,1]){
        add(new THREE.BoxGeometry(w*.17,h*.105,Math.max(5,d*.025)),lamp,x+side*w*.34,y+h*.57,z-d*.48,-.12,0,side*.12);
        add(new THREE.BoxGeometry(w*.12,h*.07,Math.max(4,d*.018)),red,x+side*w*.35,y+h*.43,z+d*.48);
        add(new THREE.BoxGeometry(w*.12,h*.06,Math.max(4,d*.018)),lamp,x+side*w*.35,y+h*.36,z+d*.48);
        add(new THREE.BoxGeometry(w*.11,h*.035,Math.max(3,d*.014)),trim,x+side*w*.34,y+h*.22,z-d*.49);
      }
      add(new THREE.BoxGeometry(w*.76,h*.13,Math.max(8,d*.04)),trim,x,y+h*.18,z-d*.49);
      add(new THREE.BoxGeometry(w*.76,h*.13,Math.max(8,d*.04)),trim,x,y+h*.18,z+d*.49);
      add(new THREE.BoxGeometry(w*.16,h*.045,3),chrome,x,y+h*.22,z-d*.515);
      // Roof rails and subtle bonnet / shoulder creases.
      for(const side of [-1,1]){
        add(new THREE.BoxGeometry(4,4,d*.29),chrome,x+side*cabinW*.39,y+h*1.16,z);
        add(new THREE.BoxGeometry(2,2,d*.31),chrome,x+side*w*.37,y+h*.56,z-d*.015);
      }
      // Wheel-arch shadow inserts are separate from the tire parts.
      add(new THREE.BoxGeometry(w*.92,4,d*.76),trim,x,y+h*.035,z);
    }else if(tire){
      const radius=Math.max(5,Math.min(w,d)*.49),width=Math.max(5,h);
      const rubber=partMaterial("#171d25",.08,.88);
      add(new THREE.CylinderGeometry(radius,radius,width,48,1,false),rubber,x,y+h/2,z,0,0,Math.PI/2);
      const rimMat=partMaterial("#b8c5d1",.82,.22);
      add(new THREE.CylinderGeometry(radius*.64,radius*.64,width*1.04,40),rimMat,x,y+h/2,z,0,0,Math.PI/2);
      add(new THREE.CylinderGeometry(radius*.23,radius*.23,width*1.1,32),partMaterial("#46596a",.8,.2),x,y+h/2,z,0,0,Math.PI/2);
      const spokeMat=partMaterial("#d5e2ed",.88,.18),hubMat=partMaterial("#8296a8",.9,.16);
      for(let n=0;n<10;n++){const a=n*Math.PI/5;add(new THREE.BoxGeometry(width*1.12,Math.max(2,radius*.055),Math.max(2,radius*.085)),spokeMat,x,y+h/2+Math.cos(a)*radius*.38,z+Math.sin(a)*radius*.38,-a,0,0);}
      add(new THREE.CylinderGeometry(radius*.12,radius*.12,width*1.18,24),hubMat,x,y+h/2,z,0,0,Math.PI/2);
      const ring=new THREE.TorusGeometry(radius*.79,Math.max(1,radius*.045),8,40);add(ring,partMaterial("#303b47",.12,.78),x,y+h/2,z,0,Math.PI/2,0);
      // Raised tread blocks are actual mesh geometry wrapped around the tire envelope.
      const treadMat=partMaterial("#252d36",.04,.94);
      for(let row=-1;row<=1;row++)for(let n=0;n<24;n++){
        const a=n*Math.PI*2/24,offset=row*width*.29;
        const block=new THREE.BoxGeometry(Math.max(2,width*.18),Math.max(2,radius*.105),Math.max(2,radius*.13));
        add(block,treadMat,x+Math.cos(a)*radius*.965,y+h/2+offset,z+Math.sin(a)*radius*.965,-a,0,0);
      }
    }else{
      let geometry;
      if(/ماسورة مربعة|قطاع مربع|قطاع مستطيل|أنبوب مربع/i.test(profile)){
        const wall=Math.max(.8,Number(o.thickness)||1.5);
        let sectionW,sectionD;\n        if(h>=w&&h>=d){sectionW=w;sectionD=d;}\n        else if(w>=h&&w>=d){sectionW=h;sectionD=d;}\n        else{sectionW=w;sectionD=h;}\n        geometry=orientTubeAlongLongestAxis(hollowRectangularTubeGeometry(sectionW,sectionD,Math.max(w,h,d),wall),w,h,d);
        add(geometry,partMaterial(o.color||"#aeb8c2",.72,.28),x,y+h/2,z);
      }else if(o.type==="micro-body"){
        geometry=roundedBodyGeometry(w,d,h);
      }else if(o.type==="micro-arm"){
        geometry=extrudedPlanform(w,d,h,Math.max(1,w*.16));
      }else if(o.type==="micro-blade"){
        const shape=new THREE.Shape();
        shape.moveTo(-1.8,2);shape.quadraticCurveTo(-2.2,8,-1.15,17);
        shape.quadraticCurveTo(-.7,20,.15,20);shape.quadraticCurveTo(1.15,16,1.55,8);
        shape.quadraticCurveTo(1.9,3,1.8,2);shape.closePath();
        geometry=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.7,h),bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.35,bevelThickness:.25,curveSegments:8});
        geometry.translate(0,0,-Math.max(.7,h)/2);geometry.rotateX(Math.PI/2);
      }else
      if(o.type==="torus"){
        const tube=Math.max(.35,h/2),radius=Math.max(1,Math.min(w,d)/2-tube);
        geometry=new THREE.TorusGeometry(radius,tube,12,64);
        geometry.rotateX(Math.PI/2);
      }else if(o.type==="cylinder")geometry=new THREE.CylinderGeometry(Math.max(1,Math.min(w,d)/2),Math.max(1,Math.min(w,d)/2),h,48,1,false);
      else geometry=new THREE.BoxGeometry(w,h,d,1,1,1);
      add(geometry,partMaterial(o.color||"#c49a55",.58,.27),x,y+h/2,z,(Number(o.rx)||0)*Math.PI/180,(Number(o.ry)||0)*Math.PI/180,(Number(o.rz)||0)*Math.PI/180);
    }
    group.userData.objectId=o.id;api.root.add(group);return group;
  }
  function render(state){
    if(!api.available||!api.renderer)return false;
    api.lastState=state;
    const objects=Array.isArray(state.objects)?state.objects:[];
    const signature=JSON.stringify({objects,explodedView:!!state.explodedView,explodeOffsets:state.explodeOffsets||{},assemblyGuideOn:!!state.assemblyGuideOn,assemblyStep:state.assemblyStep||0});
    const rebuild=signature!==api.geometrySignature;
    if(rebuild){clearGroup(api.root);api.meshes=[];}
    const center=objects.length?objects.reduce((v,o)=>[v[0]+Number(o.x||0)/objects.length,v[1]+(Number(o.y||0)+Number(o.h||0)/2)/objects.length,v[2]+Number(o.z||0)/objects.length],[0,0,0]):[0,0,0];
    const visible=state.assemblyGuideOn?objects.slice(0,Math.max(1,Math.min(objects.length,state.assemblyStep+1))):objects;
    const rendered=visible.map((o,index)=>{
      if(!state.explodedView)return o;
      let dx=o.x-center[0],dy=o.y+o.h/2-center[1],dz=o.z-center[2],len=Math.hypot(dx,dy,dz);
      if(len<1){dx=(index%3)-1;dy=Math.floor(index/3)%2?.6:0;dz=1;len=Math.hypot(dx,dy,dz);}
      const gap=Math.max(90,Math.min(260,Math.max(o.w,o.h,o.d)*.22)),extra=state.explodeOffsets?.[o.id]||{x:0,y:0,z:0};
      return {...o,x:o.x+dx/len*gap+(extra.x||0),y:o.y+dy/len*gap+(extra.y||0),z:o.z+dz/len*gap+(extra.z||0)};
    });
    if(rebuild)rendered.forEach(o=>{buildPart(o);});
    if(rebuild)api.geometrySignature=signature;
    api.meshes.forEach(mesh=>{const selected=mesh.userData.objectId===state.selectedId;if(mesh.material&&mesh.material.emissive){mesh.material.emissive.set(selected?"#123c58":"#000000");mesh.material.emissiveIntensity=selected?.38:0;}});
    if(rebuild||!api.bounds){
      api.bounds=new THREE.Box3().setFromObject(api.root);if(api.externalRoot)api.bounds.union(new THREE.Box3().setFromObject(api.externalRoot));
      const size=api.bounds.isEmpty()?new THREE.Vector3(600,300,400):api.bounds.getSize(new THREE.Vector3());
      api.objectCenter=api.bounds.isEmpty()?new THREE.Vector3(0,150,0):api.bounds.getCenter(new THREE.Vector3());
      api.maxDim=Math.max(size.x,size.y,size.z,300);
    }
    return renderView(state);
  }
  function renderView(state){
    if(!api.available||!api.renderer||!api.camera||!api.objectCenter)return false;
    const objectCenter=api.objectCenter,maxDim=api.maxDim;
    const panX=Number(state.panX)||0,panY=Number(state.panY)||0;
    const target=new THREE.Vector3(objectCenter.x-panX*maxDim/500,objectCenter.y+panY*maxDim/500,objectCenter.z);
    api.target.copy(target);
    const angle=(Number.isFinite(Number(state.angle))?Number(state.angle):35)*Math.PI/180;
    const pitch=Math.max(5,Math.min(85,Number.isFinite(Number(state.pitch))?Number(state.pitch):24))*Math.PI/180;
    const zoom=Math.max(.35,Math.min(5,Number.isFinite(Number(state.zoom))?Number(state.zoom):1));
    const distance=maxDim*2.25/zoom;
    api.camera.position.set(target.x+Math.cos(angle)*Math.cos(pitch)*distance,target.y+Math.sin(pitch)*distance,target.z+Math.sin(angle)*Math.cos(pitch)*distance);
    api.camera.lookAt(target);
    api.renderer.render(api.scene,api.camera);
    return true;
  }
  function pickTarget(event,canvas){
    if(!api.available||!api.camera||!api.meshes.length)return null;
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;
    api.pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    api.raycaster.setFromCamera(api.pointer,api.camera);
    const hits=api.raycaster.intersectObjects(api.meshes,false);
    if(!hits.length)return null;
    const id=hits[0].object.userData.objectId;
    return {getAttribute:name=>name==="data-object-id"?id:null};
  }
  function addExternalModel(group){
    if(!api.available||!api.scene||!group)return false;
    if(api.externalRoot)clearGroup(api.externalRoot);
    api.externalRoot.add(group);
    api.externalMeshes=[];
    group.traverse(node=>{if(node.isMesh){applyBlueprintMesh(node);api.externalMeshes.push(node);}});
    api.bounds=new THREE.Box3().setFromObject(api.root);
    api.bounds.union(new THREE.Box3().setFromObject(api.externalRoot));
    if(api.bounds.isEmpty()){api.objectCenter.set(0,150,0);api.maxDim=600;}
    else{const size=api.bounds.getSize(new THREE.Vector3());api.objectCenter=api.bounds.getCenter(new THREE.Vector3());api.maxDim=Math.max(size.x,size.y,size.z,300);}
    const state=api.lastState||{angle:35,pitch:24,zoom:1,panX:0,panY:0};
    renderView({...state,zoom:Math.min(5,Math.max(.35,Math.min(Number(state.zoom)||1,1.15)))});
    return true;
  }
  function clearExternalModel(){
    if(api.externalRoot)clearGroup(api.externalRoot);
    api.externalMeshes=[];
    api.bounds=new THREE.Box3().setFromObject(api.root);
    const size=api.bounds.isEmpty()?new THREE.Vector3(600,300,400):api.bounds.getSize(new THREE.Vector3());
    api.objectCenter=api.bounds.isEmpty()?new THREE.Vector3(0,150,0):api.bounds.getCenter(new THREE.Vector3());
    api.maxDim=Math.max(size.x,size.y,size.z,300);
    if(api.lastState)renderView(api.lastState);
  }
  api.init=init;api.render=render;api.renderView=renderView;api.pickTarget=pickTarget;api.addExternalModel=addExternalModel;api.clearExternalModel=clearExternalModel;
  window.Naseej3D=api;
})();