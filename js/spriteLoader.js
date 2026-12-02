/**
 * spriteLoader.js
 * Loads and caches SVG/bitmap body-part images for sprite rendering.
 *
 * Built-in parts come from the PART_CATALOGUE. Users can also assign custom
 * textures (individual images or slices from a sprite sheet) per body part.
 * Custom parts override built-in parts for the same key.
 */

// ─── Part catalogue ──────────────────────────────────────────────────────────
// Maps bodyType → { boneKey: { file, pivotY, naturalH } }

const PART_CATALOGUE = {
  'adult-male': {
    'head':         { file: 'assets/parts/human/head.svg',         pivotY: 29,  naturalH: 90  },
    'neck':         { file: 'assets/parts/human/neck.svg',         pivotY: 4,   naturalH: 44  },
    'torso':        { file: 'assets/parts/human/torso.svg',        pivotY: 6,   naturalH: 112 },
    'pelvis':       { file: 'assets/parts/human/pelvis.svg',       pivotY: 6,   naturalH: 50  },
    'upper-arm-l':  { file: 'assets/parts/human/upper-arm-l.svg',  pivotY: 4,   naturalH: 96  },
    'upper-arm-r':  { file: 'assets/parts/human/upper-arm-r.svg',  pivotY: 4,   naturalH: 96  },
    'lower-arm-l':  { file: 'assets/parts/human/lower-arm-l.svg',  pivotY: 4,   naturalH: 80  },
    'lower-arm-r':  { file: 'assets/parts/human/lower-arm-r.svg',  pivotY: 4,   naturalH: 80  },
    'hand-l':       { file: 'assets/parts/human/hand-l.svg',       pivotY: 34,  naturalH: 44  },
    'hand-r':       { file: 'assets/parts/human/hand-r.svg',       pivotY: 34,  naturalH: 44  },
    'upper-leg-l':  { file: 'assets/parts/human/upper-leg-l.svg',  pivotY: 4,   naturalH: 112 },
    'upper-leg-r':  { file: 'assets/parts/human/upper-leg-r.svg',  pivotY: 4,   naturalH: 112 },
    'lower-leg-l':  { file: 'assets/parts/human/lower-leg-l.svg',  pivotY: 4,   naturalH: 108 },
    'lower-leg-r':  { file: 'assets/parts/human/lower-leg-r.svg',  pivotY: 4,   naturalH: 108 },
    'foot-l':       { file: 'assets/parts/human/foot-l.svg',       pivotY: 14,  naturalH: 30  },
    'foot-r':       { file: 'assets/parts/human/foot-r.svg',       pivotY: 14,  naturalH: 30  },
  },
  horse: {
    'head':                { file: 'assets/parts/horse/head.svg',               pivotY: 85,  naturalH: 90  },
    'neck':                { file: 'assets/parts/horse/neck.svg',               pivotY: 5,   naturalH: 110 },
    'body':                { file: 'assets/parts/horse/body.svg',               pivotY: 20,  naturalH: 80  },
    'upper-leg-front-l':   { file: 'assets/parts/horse/upper-leg-front-l.svg', pivotY: 4,   naturalH: 104 },
    'upper-leg-front-r':   { file: 'assets/parts/horse/upper-leg-front-r.svg', pivotY: 4,   naturalH: 104 },
    'lower-leg-front-l':   { file: 'assets/parts/horse/lower-leg-front-l.svg', pivotY: 4,   naturalH: 92  },
    'lower-leg-front-r':   { file: 'assets/parts/horse/lower-leg-front-r.svg', pivotY: 4,   naturalH: 92  },
    'upper-leg-rear-l':    { file: 'assets/parts/horse/upper-leg-rear-l.svg',  pivotY: 4,   naturalH: 100 },
    'upper-leg-rear-r':    { file: 'assets/parts/horse/upper-leg-rear-r.svg',  pivotY: 4,   naturalH: 100 },
    'lower-leg-rear-l':    { file: 'assets/parts/horse/lower-leg-rear-l.svg',  pivotY: 4,   naturalH: 88  },
    'lower-leg-rear-r':    { file: 'assets/parts/horse/lower-leg-rear-r.svg',  pivotY: 4,   naturalH: 88  },
    'hoof-l':              { file: 'assets/parts/horse/hoof-l.svg',            pivotY: 10,  naturalH: 26  },
    'hoof-r':              { file: 'assets/parts/horse/hoof-r.svg',            pivotY: 10,  naturalH: 26  },
    'tail':                { file: 'assets/parts/horse/tail.svg',              pivotY: 6,   naturalH: 80  },
  },
  dog: {
    'head':        { file: 'assets/parts/dog/head.svg',       pivotY: 64,  naturalH: 70  },
    'neck':        { file: 'assets/parts/dog/neck.svg',       pivotY: 4,   naturalH: 72  },
    'body':        { file: 'assets/parts/dog/body.svg',       pivotY: 18,  naturalH: 64  },
    'upper-leg-l': { file: 'assets/parts/dog/upper-leg-l.svg', pivotY: 4, naturalH: 76  },
    'upper-leg-r': { file: 'assets/parts/dog/upper-leg-r.svg', pivotY: 4, naturalH: 76  },
    'lower-leg-l': { file: 'assets/parts/dog/lower-leg-l.svg', pivotY: 4, naturalH: 64  },
    'lower-leg-r': { file: 'assets/parts/dog/lower-leg-r.svg', pivotY: 4, naturalH: 64  },
    'paw-l':       { file: 'assets/parts/dog/paw-l.svg',       pivotY: 6,  naturalH: 26  },
    'paw-r':       { file: 'assets/parts/dog/paw-r.svg',       pivotY: 6,  naturalH: 26  },
    'tail':        { file: 'assets/parts/dog/tail.svg',        pivotY: 6,  naturalH: 60  },
  },
  cat: {
    'head':        { file: 'assets/parts/cat/head.svg',       pivotY: 64,  naturalH: 68  },
    'neck':        { file: 'assets/parts/cat/neck.svg',       pivotY: 4,   naturalH: 56  },
    'body':        { file: 'assets/parts/cat/body.svg',       pivotY: 14,  naturalH: 56  },
    'upper-leg-l': { file: 'assets/parts/cat/upper-leg-l.svg', pivotY: 4, naturalH: 64  },
    'upper-leg-r': { file: 'assets/parts/cat/upper-leg-r.svg', pivotY: 4, naturalH: 64  },
    'lower-leg-l': { file: 'assets/parts/cat/lower-leg-l.svg', pivotY: 4, naturalH: 52  },
    'lower-leg-r': { file: 'assets/parts/cat/lower-leg-r.svg', pivotY: 4, naturalH: 52  },
    'paw-l':       { file: 'assets/parts/cat/paw-l.svg',       pivotY: 6,  naturalH: 22  },
    'paw-r':       { file: 'assets/parts/cat/paw-r.svg',       pivotY: 6,  naturalH: 22  },
    'tail':        { file: 'assets/parts/cat/tail.svg',        pivotY: 6,  naturalH: 90  },
  },
};

PART_CATALOGUE['adult-female'] = PART_CATALOGUE['adult-male'];
PART_CATALOGUE['child']        = PART_CATALOGUE['adult-male'];

// ─── Cache ───────────────────────────────────────────────────────────────────
// builtInCache[bodyType][partKey] = { img, pivotY, naturalH, w, h, src }
const builtInCache = {};
// customCache[bodyType][partKey] = { img, pivotY, naturalH, w, h, src }
const customCache = {};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function normalizePart(img, meta = {}, fallback = {}) {
  const w = meta.w || meta.naturalW || img.naturalWidth || fallback.w || 0;
  const h = meta.h || meta.naturalH || img.naturalHeight || fallback.h || 0;
  return {
    img,
    pivotY: meta.pivotY ?? fallback.pivotY ?? 0,
    naturalH: meta.naturalH ?? fallback.naturalH ?? h,
    w,
    h,
    offsetX: meta.offsetX ?? 0,
    offsetY: meta.offsetY ?? 0,
    scale: meta.scale ?? 1,
    rotation: meta.rotation ?? 0,
    src: meta.src || fallback.src || img.src,
    name: meta.name || fallback.name || ''
  };
}

export function getPartCatalogue(bodyType) {
  return PART_CATALOGUE[bodyType] || {};
}

export function getBodyPartKeys(bodyType) {
  return Object.keys(getPartCatalogue(bodyType));
}

export async function loadSprites(bodyType, customParts = null) {
  const catalogue = PART_CATALOGUE[bodyType];
  if (!catalogue) return {};

  if (!builtInCache[bodyType]) {
    builtInCache[bodyType] = {};
    await Promise.all(Object.entries(catalogue).map(async ([partKey, meta]) => {
      try {
        const img = await loadImage(meta.file);
        builtInCache[bodyType][partKey] = normalizePart(img, meta, meta);
      } catch {
        console.warn(`[spriteLoader] missing: ${meta.file}`);
      }
    }));
  }

  if (customParts) {
    await loadCustomParts(bodyType, customParts);
  }

  return getSprites(bodyType);
}

export async function loadCustomParts(bodyType, customParts = {}) {
  if (!customCache[bodyType]) customCache[bodyType] = {};
  const entries = Object.entries(customParts || {});
  await Promise.all(entries.map(async ([partKey, meta]) => {
    if (!meta || !meta.src) return;
    const cached = customCache[bodyType][partKey];
    if (cached && cached.src === meta.src && cached.pivotY === (meta.pivotY ?? cached.pivotY)) {
      // Update transform fields even when image src unchanged
      customCache[bodyType][partKey] = { ...cached, ...meta, img: cached.img, w: meta.w || cached.w, h: meta.h || cached.h };
      return;
    }
    try {
      const img = await loadImage(meta.src);
      customCache[bodyType][partKey] = normalizePart(img, meta, getPartCatalogue(bodyType)[partKey] || {});
    } catch (err) {
      console.warn(`[spriteLoader] custom part failed: ${partKey}`, err);
    }
  }));

  // Remove cached custom parts no longer present
  for (const key of Object.keys(customCache[bodyType])) {
    if (!customParts[key]) delete customCache[bodyType][key];
  }
  return customCache[bodyType];
}

export function setCustomPart(bodyType, partKey, partData) {
  if (!customCache[bodyType]) customCache[bodyType] = {};
  if (!partData) {
    delete customCache[bodyType][partKey];
    return;
  }
  const img = partData.img;
  if (img) {
    customCache[bodyType][partKey] = normalizePart(img, partData, getPartCatalogue(bodyType)[partKey] || {});
  }
}

export function getSprites(bodyType) {
  const base = builtInCache[bodyType] || {};
  const custom = customCache[bodyType] || {};
  return { ...base, ...custom };
}

export function getCustomSprites(bodyType) {
  return customCache[bodyType] || {};
}

export function clearSpriteCache(bodyType = null) {
  if (bodyType) {
    delete builtInCache[bodyType];
    delete customCache[bodyType];
  } else {
    Object.keys(builtInCache).forEach(k => delete builtInCache[k]);
    Object.keys(customCache).forEach(k => delete customCache[k]);
  }
}
