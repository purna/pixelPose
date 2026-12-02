// ─── Joint angle constraints (anatomical limits) ──────────────────────────
function norm180(a) {
  return ((a + 180) % 360 + 360) % 360 - 180;
}

// Signed angle at `joint` between vectors (parent→joint reversed) and (joint→child).
function signedAngle(parent, joint, child) {
  const v1x = parent.x - joint.x, v1y = parent.y - joint.y;
  const v2x = child.x - joint.x, v2y = child.y - joint.y;
  const cross = v1x * v2y - v1y * v2x;
  const dot = v1x * v2x + v1y * v2y;
  return Math.atan2(cross, dot) * 180 / Math.PI;
}

// Build parent map from bones (rooted at pelvis) and resolve the constrained
// chain (parent, joint, child) for every entry in constraints.angles.
function buildAngleChains(bones, nodeMap, angles) {
  const adj = new Map();
  bones.forEach(([a, b]) => {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b);
    adj.get(b).push(a);
  });
  const parent = new Map();
  const root = nodeMap.has('pelvis') ? 'pelvis' : bones[0] && bones[0][0];
  if (!root) return [];
  const queue = [root];
  const seen = new Set([root]);
  while (queue.length) {
    const cur = queue.shift();
    for (const nb of adj.get(cur) || []) {
      if (!seen.has(nb)) { parent.set(nb, cur); seen.add(nb); queue.push(nb); }
    }
  }
  const chains = [];
  for (const [jointId, def] of Object.entries(angles)) {
    const parentId = parent.get(jointId);
    if (!parentId) continue;
    const childId = (adj.get(jointId) || []).find(id => parent.get(id) === jointId);
    if (!childId) continue;
    chains.push({ def, joint: nodeMap.get(jointId), parent: nodeMap.get(parentId), child: nodeMap.get(childId) });
  }
  return chains;
}

// Clamp each constrained joint to its rest-relative limits by rotating the
// child node about the joint (grandchildren are reeled in by the distance pass).
function enforceJointAngles(chains, pinned) {
  for (const { def, joint, parent, child } of chains) {
    if (!joint || !parent || !child || pinned.has(joint.id)) continue;
    const ang = signedAngle(parent, joint, child);
    const dev = norm180(ang - def.rest);
    let over = null;
    if (def.mode === 'hinge') {
      // t = +1 or -1: flexion direction. Allowed: t*dev ∈ [-hyper, +flex]
      const d = dev * def.t;
      if (d > def.flex) over = def.rest + def.t * def.flex;
      else if (d < -def.hyper) over = def.rest - def.t * def.hyper;
    } else {
      if (dev > def.span) over = def.rest + def.span;
      else if (dev < -def.span) over = def.rest - def.span;
    }
    if (over !== null) {
      const target = def.rest + norm180(over - def.rest);
      const r = (target - ang) * Math.PI / 180;
      const dx = child.x - joint.x, dy = child.y - joint.y;
      const cos = Math.cos(r), sin = Math.sin(r);
      child.x = joint.x + dx * cos - dy * sin;
      child.y = joint.y + dx * sin + dy * cos;
    }
  }
}

export function solveIK(state, iterations = 30) {
  if (!state.bones || !state.constraints || !state.constraints.distances) return;
  
  const bones = state.bones;
  const constraints = state.constraints.distances;
  const nodes = state.nodes;
  
  const nodeMap = new Map();
  nodes.forEach(n => nodeMap.set(n.id, n));

  // Determine root
  let rootNodeId = 'pelvis';
  if (!nodeMap.has(rootNodeId) && bones.length > 0) {
    rootNodeId = bones[0][0];
  }
  
  const pinned = new Set();
  
  if (state.dragNode) {
    pinned.add(state.dragNode.id);
    // Pin root when dragging anything else
    if (state.dragNode.id !== rootNodeId) {
      pinned.add(rootNodeId);
    }
  }

  // Pre-calculate full constraint map with fast lookups
  const targetDistances = [];
  bones.forEach(([idA, idB]) => {
    const key1 = `${idA}-${idB}`;
    const key2 = `${idB}-${idA}`;
    const targetDist = constraints[key1] || constraints[key2];
    if (targetDist !== undefined) {
      targetDistances.push({
        a: nodeMap.get(idA),
        b: nodeMap.get(idB),
        dist: targetDist
      });
    }
  });

  const angleChains = (state.anatomicalLimits !== false && state.constraints.angles)
    ? buildAngleChains(bones, nodeMap, state.constraints.angles)
    : [];

  for (let i = 0; i < iterations; i++) {
    // 1. Enforce length constraints
    for (const constraint of targetDistances) {
      const { a, b, dist } = constraint;
      if (!a || !b) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const currentDist = Math.hypot(dx, dy);
      
      if (currentDist === 0) continue;
      
      const diff = (currentDist - dist) / currentDist;
      const offsetX = dx * diff * 0.5;
      const offsetY = dy * diff * 0.5;
      
      const aPinned = pinned.has(a.id);
      const bPinned = pinned.has(b.id);
      
      if (!aPinned && !bPinned) {
        a.x += offsetX;
        a.y += offsetY;
        b.x -= offsetX;
        b.y -= offsetY;
      } else if (!aPinned && bPinned) {
        a.x += offsetX * 2;
        a.y += offsetY * 2;
      } else if (aPinned && !bPinned) {
        b.x -= offsetX * 2;
        b.y -= offsetY * 2;
      }
    }
    
    // 2. Enforce joint angle limits (elbows/knees bend one way, necks twist only so far)
    enforceJointAngles(angleChains, pinned);

    // 3. Enforce foot grounding
    if (state.footAnchor && state.currentFootNodes && state.currentFootNodes.length > 0) {
      state.currentFootNodes.forEach(fid => {
        const f = nodeMap.get(fid);
        if (f) {
          f.y = state.currentGroundY;
        }
      });
    }
  }
}

// Lightweight angle-only clamp for free-drag mode (no distance solving).
export function clampJointAngles(state) {
  if (state.anatomicalLimits === false || !state.constraints || !state.constraints.angles) return;
  const nodeMap = new Map(state.nodes.map(n => [n.id, n]));
  const chains = buildAngleChains(state.bones, nodeMap, state.constraints.angles);
  const pinned = state.dragNode ? new Set([state.dragNode.id]) : new Set();
  enforceJointAngles(chains, pinned);
}
