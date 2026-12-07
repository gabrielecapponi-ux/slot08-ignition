import * as THREE from 'three';

// Stock wheels arrive as four wheels in a single Blender mesh per material.
// Keep the calipers in the body batch and spin the other surfaces around each axle.
export function carSurface(name, materialName = '') {
  if (/^GT_(tyre|alloy|wheel_spoke)/.test(name)) return 'wheel';
  if (/^GT_(tail_signature|boomerang_tail)(?:_\d+)?$/.test(name) && (!materialName || /^MAT_tail_lens/.test(materialName))) return 'stop';
  if (/^GT_(headlight_lens|stage_lamp_lens|LED_signature|touring_LED|trident_light|classic_projector)(?:_\d+)?$/.test(name) && (!materialName || /^MAT_(optical_lens|headlamp)/.test(materialName))) return 'headlight';
  return '';
}

function stockAxles(source) {
  const tyre = source?.getObjectByName('GT_tyre');
  if (!tyre?.isMesh) return null;
  const bounds = [new THREE.Box3(), new THREE.Box3()];
  const point = new THREE.Vector3();
  const vertices = tyre.geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    point.fromBufferAttribute(vertices, i).applyMatrix4(tyre.matrixWorld);
    bounds[Number(point.x > 0)].expandByPoint(point);
  }
  if (bounds.some(box => box.isEmpty())) return null;
  const [rear, front] = bounds.map(box => box.getCenter(new THREE.Vector3()));
  return { pivots: new THREE.Vector4(rear.x, rear.y, front.x, front.y), radius: (bounds[0].max.y - bounds[0].min.y) / 2, floor:Math.min(bounds[0].min.y,bounds[1].min.y) };
}

function rollingMaterial(material, pivots, turn) {
  const wheel = material.clone(),compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  // Freeze the inherited hook now. The shared static finish may receive a
  // shelter wrapper later; looking it up during compilation would inherit that
  // wrapper a second time on the wheel.
  wheel.onBeforeCompile = (shader,renderer) => {
    compile.call(wheel,shader,renderer);
    shader.uniforms.slotAxles = { value: pivots };
    shader.uniforms.slotTurn = turn;
    shader.vertexShader = 'uniform vec4 slotAxles;\nuniform vec2 slotTurn;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      mat2 wheelRotation = mat2(slotTurn.x, slotTurn.y, -slotTurn.y, slotTurn.x);
      objectNormal.xy = wheelRotation * objectNormal.xy;
      #ifdef USE_TANGENT
        objectTangent.xy = wheelRotation * objectTangent.xy;
      #endif
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec2 pivot = position.x > 0.0 ? slotAxles.zw : slotAxles.xy;
      transformed.xy = pivot + wheelRotation * (position.xy - pivot);
    `);
  };
  wheel.customProgramCacheKey = () => key+'|slot-stock-wheel-v3';
  return wheel;
}

export function installCarMotion(root, source) {
  // Preparation can revisit a live car. Its pivots/materials already belong to
  // that instance: wrapping them again doubles rotation and leaks empty rotors.
  if(root.userData.motion)return root.userData.motion;
  const axles = stockAxles(source);
  const motion = { turn: { value: new THREE.Vector2(1, 0) }, wheels: [], radius: axles?.radius || .033, floor:axles?.floor??0, angle: 0, distance: null, brake: null, brakes: [] };
  root.userData.motion = motion;
  const replacedOwned=new Set();
  root.traverse(node => {
    if (!node.isMesh) return;
    const role = node.userData.carSurface;
    if (role === 'wheel' && axles) {
      const original=node.material;
      node.material = rollingMaterial(original, axles.pivots, motion.turn);
      if(node.userData.ownMaterial)replacedOwned.add(original);
      node.userData.ownMaterial = true;
    }
    if (role === 'stop' || role === 'headlight') {
      const original = node.material;
      node.material = original.clone();
      if(node.userData.ownMaterial)replacedOwned.add(original);
      node.userData.ownMaterial = true;
      // Imported optical surfaces may have no emissive colour. Intensity alone
      // cannot light a black emitter; keep trim out of this material batch.
      if(node.material.emissive && node.material.emissive.r + node.material.emissive.g + node.material.emissive.b < 1e-6)
        node.material.emissive.copy(role === 'stop' ? node.material.color : new THREE.Color('#e3efff'));
      node.material.emissiveIntensity = role === 'stop' ? .55 : 1.65;
      if (role === 'stop') {motion.brake = node.material;motion.brakes.push(node.material);}
    }
  });
  // A finish can be shared by a static body batch and a rolling batch. Dispose
  // superseded private materials only after finding all still-live references.
  const live=new Set();root.traverse(node=>{for(const m of [].concat(node.material??[]))live.add(m);});
  for(const material of replacedOwned)if(!live.has(material))material.dispose();
  const sets = root.children.filter(node => /^PART_(wheels|tyres)_/.test(node.name));
  // Precision wheel sets have a local origin at each hub. Two assemblies face
  // in the opposite direction, so their local Z rotations need the opposite sign.
  for (const set of sets) for (const hub of set.children) {
    const rotor = new THREE.Group();
    const rotating=[];
    hub.traverse(node=>{if(node.isMesh&&!/caliper/i.test(node.material.name))rotating.push(node);});
    if (!rotating.length) continue;
    const rubber = rotating.find(node => /tyre compound/i.test(node.material.name));
    if (rubber) {
      rubber.geometry.computeBoundingBox();
      const box = rubber.geometry.boundingBox;
      motion.radius = (box.max.y - box.min.y) / 2 * hub.scale.x;
    }
    hub.add(rotor);
    // Blender empties can wrap a multi-material mesh one level below the hub.
    // Preserve each mesh's transform when collecting those exported surfaces.
    rotor.updateWorldMatrix(true,false);
    for(const node of rotating)rotor.attach(node);
    const direction = new THREE.Vector3(0, 0, 1).applyQuaternion(hub.quaternion).z;
    motion.wheels.push({ rotor, sign: Math.sign(direction) || 1 });
  }
  return motion;
}

export function updateCarMotion(root, car, dt,alpha=1) {
  const motion = root.userData.motion;
  if (!motion) return;
  if (Number.isFinite(car.distance)) {
    const continuous=Number.isFinite(car.previousDistance)&&Math.abs(car.distance-car.previousDistance)<1;
    const distance=continuous?car.previousDistance+(car.distance-car.previousDistance)*alpha:car.distance;
    if (motion.distance !== null && distance >= motion.distance) {
      const travel = (distance - motion.distance) * (car.pose?.metric || 1);
      motion.angle = (motion.angle - travel / motion.radius) % (2 * Math.PI);
    }
    motion.distance = distance;
    motion.turn.value.set(Math.cos(motion.angle), Math.sin(motion.angle));
    for (const { rotor, sign } of motion.wheels) rotor.rotation.z = sign * motion.angle;
  }
  if (motion.brake) {
    const braking = (car.state === 'slotted'||car.state==='pit'&&car.pit?.phase==='entering') && car.speed > .25 && car.throttle < .45;
    const target = braking ? 3.4 : .55;
    for(const material of motion.brakes)material.emissiveIntensity = THREE.MathUtils.damp(material.emissiveIntensity, target, 20, dt);
  }
}
