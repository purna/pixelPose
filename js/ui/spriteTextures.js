import { getBodyPartKeys, getPartCatalogue, loadCustomParts, getSprites } from '../spriteLoader.js';

let _state = null;
let _callbacks = null;
let _initialized = false;
let _currentSheet = null;
let _sheetRegions = [];

function getCustomParts(bodyType) {
  if (!_state.sprite.customParts[bodyType]) _state.sprite.customParts[bodyType] = {};
  return _state.sprite.customParts[bodyType];
}

function ensurePartUI() {
  // Ensure texture assignment section exists; if not, create it inside sprite panel
  let panel = document.querySelector('[data-panel="sprite"]');
  if (!panel) return;
  if (document.getElementById('texturePartSelect')) return;

  const section = document.createElement('div');
  section.className = 'settings-section';
  section.id = 'textureSection';
  section.innerHTML = `
    <h4>Body Part Textures</h4>
    <p class="settings-hint">Assign an image to a body part. Custom textures override built-in SVG parts.</p>
    <div class="color-row">
      <label for="texturePartSelect">Part</label>
      <select id="texturePartSelect"></select>
    </div>
    <div class="color-row" style="gap:8px;align-items:center;">
      <input type="file" id="textureUploadInput" accept="image/*" style="display:none">
      <button class="btn tiny" id="textureUploadBtn"><i class="fas fa-upload"></i> Upload Image</button>
      <button class="btn tiny" id="textureClearBtn"><i class="fas fa-times"></i> Clear</button>
    </div>
    <div class="color-row slider-row">
      <label>Pivot Y</label>
      <input type="range" id="texturePivotY" min="0" max="200" value="0" class="range-small">
      <span id="texturePivotYVal" class="val-display">0</span>
    </div>
    <div class="color-row slider-row">
      <label>Scale</label>
      <input type="range" id="textureScale" min="10" max="300" value="100" class="range-small">
      <span id="textureScaleVal" class="val-display">100%</span>
    </div>
    <div class="color-row slider-row">
      <label>Offset X</label>
      <input type="range" id="textureOffsetX" min="-100" max="100" value="0" class="range-small">
      <span id="textureOffsetXVal" class="val-display">0</span>
    </div>
    <div class="color-row slider-row">
      <label>Offset Y</label>
      <input type="range" id="textureOffsetY" min="-100" max="100" value="0" class="range-small">
      <span id="textureOffsetYVal" class="val-display">0</span>
    </div>
    <div class="color-row slider-row">
      <label>Rotation</label>
      <input type="range" id="textureRotation" min="-180" max="180" value="0" class="range-small">
      <span id="textureRotationVal" class="val-display">0°</span>
    </div>
    <div id="texturePreviewWrap" style="margin-top:8px;background:#111;border:1px solid #333;border-radius:6px;padding:8px;text-align:center;min-height:60px;">
      <img id="texturePreviewImg" style="max-width:100%;max-height:120px;display:none;margin:0 auto;">
      <div id="texturePreviewEmpty" style="color:#888;font-size:12px;">No custom texture assigned</div>
    </div>
    <div id="textureAssignedList" style="margin-top:8px;max-height:140px;overflow:auto;font-size:12px;"></div>
  `;
  panel.appendChild(section);

  const sheetSection = document.createElement('div');
  sheetSection.className = 'settings-section';
  sheetSection.id = 'spriteSheetSection';
  sheetSection.innerHTML = `
    <h4>Sprite Sheet Slicer</h4>
    <p class="settings-hint">Upload a sprite sheet, slice it into named regions, and assign regions to body parts.</p>
    <p class="settings-hint" style="color:var(--accent,#00ffcc);">Free CC0 sheets: <a href="https://kenney.nl/assets/modular-characters" target="_blank" rel="noopener" style="color:inherit;">Kenney Modular Characters</a> · <a href="https://opengameart.org/art-search-advanced?keys=character+sheet&field_art_type_tid%5B%5D=9" target="_blank" rel="noopener" style="color:inherit;">OpenGameArt</a> · <a href="https://itch.io/game-assets/free/tag-spritesheet" target="_blank" rel="noopener" style="color:inherit;">itch.io</a></p>
    <div class="color-row" style="gap:8px;align-items:center;">
      <input type="file" id="spriteSheetUploadInput" accept="image/*" style="display:none">
      <button class="btn tiny" id="spriteSheetUploadBtn"><i class="fas fa-file-image"></i> Upload Sheet</button>
      <button class="btn tiny" id="spriteSheetClearBtn"><i class="fas fa-trash"></i> Clear</button>
    </div>
    <div style="margin-top:8px;border:1px solid #333;background:#0a0a0f;border-radius:6px;overflow:hidden;">
      <canvas id="spriteSheetCanvas" style="display:block;max-width:100%;height:auto;cursor:crosshair;"></canvas>
    </div>
    <div class="color-row slider-row">
      <label>Cols</label>
      <input type="number" id="sheetCols" min="1" max="64" value="4" style="width:70px;">
      <label>Rows</label>
      <input type="number" id="sheetRows" min="1" max="64" value="4" style="width:70px;">
      <button class="btn tiny" id="sheetGridSliceBtn">Grid Slice</button>
    </div>
    <div class="color-row">
      <label for="sheetRegionSelect">Region</label>
      <select id="sheetRegionSelect"></select>
    </div>
    <div class="color-row">
      <label for="sheetAssignPartSelect">Assign to</label>
      <select id="sheetAssignPartSelect"></select>
    </div>
    <div class="color-row" style="gap:8px;">
      <input type="text" id="sheetRegionName" placeholder="Region name" style="flex:1;">
      <button class="btn tiny success" id="sheetAssignBtn">Assign Region</button>
    </div>
    <div id="sheetRegionsList" style="margin-top:8px;max-height:140px;overflow:auto;font-size:12px;"></div>
  `;
  panel.appendChild(sheetSection);
}

function refreshPartSelects() {
  const bodyType = _state.meta.bodyType;
  const keys = getBodyPartKeys(bodyType);
  const custom = getCustomParts(bodyType);

  const partSelect = document.getElementById('texturePartSelect');
  const sheetAssign = document.getElementById('sheetAssignPartSelect');
  [partSelect, sheetAssign].forEach(sel => {
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = keys.map(k => `<option value="${k}">${k}${custom[k] ? ' •' : ''}</option>`).join('');
    if (keys.includes(prev)) sel.value = prev;
  });
  refreshAssignedList();
  syncTextureControls();
}

function refreshAssignedList() {
  const list = document.getElementById('textureAssignedList');
  if (!list) return;
  const bodyType = _state.meta.bodyType;
  const custom = getCustomParts(bodyType);
  const keys = Object.keys(custom);
  if (keys.length === 0) {
    list.innerHTML = '<div style="color:#888;">No custom textures assigned for this body type.</div>';
    return;
  }
  list.innerHTML = keys.map(k => `
    <div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px solid #222;">
      <span>${k}</span><span style="color:#8cf;">${custom[k].name || 'custom'}</span>
    </div>`).join('');
}

function syncTextureControls() {
  const bodyType = _state.meta.bodyType;
  const partKey = document.getElementById('texturePartSelect')?.value;
  const custom = getCustomParts(bodyType);
  const meta = custom[partKey];
  const catalogue = getPartCatalogue(bodyType)[partKey] || {};
  const pivot = meta?.pivotY ?? catalogue.pivotY ?? 0;
  const scale = Math.round((meta?.scale ?? 1) * 100);
  const ox = Math.round(meta?.offsetX ?? 0);
  const oy = Math.round(meta?.offsetY ?? 0);
  const rot = Math.round(meta?.rotation ?? 0);

  const set = (id, val, labelId, label) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
    const lab = document.getElementById(labelId);
    if (lab) lab.textContent = label;
  };
  set('texturePivotY', pivot, 'texturePivotYVal', String(pivot));
  set('textureScale', scale, 'textureScaleVal', scale + '%');
  set('textureOffsetX', ox, 'textureOffsetXVal', String(ox));
  set('textureOffsetY', oy, 'textureOffsetYVal', String(oy));
  set('textureRotation', rot, 'textureRotationVal', rot + '°');

  const preview = document.getElementById('texturePreviewImg');
  const empty = document.getElementById('texturePreviewEmpty');
  if (meta?.src) {
    preview.src = meta.src;
    preview.style.display = 'block';
    empty.style.display = 'none';
  } else {
    preview.removeAttribute('src');
    preview.style.display = 'none';
    empty.style.display = 'block';
  }
}

async function assignPartImage(partKey, src, name = 'uploaded') {
  const bodyType = _state.meta.bodyType;
  const img = await loadImage(src);
  const catalogue = getPartCatalogue(bodyType)[partKey] || {};
  const custom = getCustomParts(bodyType);
  custom[partKey] = {
    src,
    name,
    pivotY: catalogue.pivotY ?? Math.round(img.naturalHeight * 0.1),
    naturalH: catalogue.naturalH ?? img.naturalHeight,
    w: img.naturalWidth,
    h: img.naturalHeight,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
    rotation: 0
  };
  await loadCustomParts(bodyType, { [partKey]: custom[partKey] });
  refreshPartSelects();
  _callbacks?.onChange?.();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function updateCurrentPartMeta(patch) {
  const bodyType = _state.meta.bodyType;
  const partKey = document.getElementById('texturePartSelect')?.value;
  if (!partKey) return;
  const custom = getCustomParts(bodyType);
  if (!custom[partKey]) return;
  Object.assign(custom[partKey], patch);
  loadCustomParts(bodyType, { [partKey]: custom[partKey] }).then(() => {
    refreshAssignedList();
    syncTextureControls();
    _callbacks?.onChange?.();
  });
}

// ─── Sprite sheet slicing ───────────────────────────────────────────────────

function drawSheet() {
  const canvas = document.getElementById('spriteSheetCanvas');
  if (!canvas || !_currentSheet) return;
  const ctx = canvas.getContext('2d');
  canvas.width = _currentSheet.width;
  canvas.height = _currentSheet.height;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(_currentSheet.img, 0, 0);
  ctx.strokeStyle = 'rgba(0,255,204,0.9)';
  ctx.lineWidth = Math.max(1, Math.round(canvas.width / 500));
  ctx.fillStyle = 'rgba(0,255,204,0.12)';
  _sheetRegions.forEach((r, i) => {
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    if (String(i) === document.getElementById('sheetRegionSelect')?.value) {
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(r.x, r.y, Math.min(r.w, 80), 16);
    ctx.fillStyle = '#00ffcc';
    ctx.font = '12px sans-serif';
    ctx.fillText(r.name || `#${i + 1}`, r.x + 3, r.y + 12);
    ctx.fillStyle = 'rgba(0,255,204,0.12)';
  });
}

function refreshSheetRegionsUI() {
  const sel = document.getElementById('sheetRegionSelect');
  if (sel) {
    const prev = sel.value;
    sel.innerHTML = _sheetRegions.map((r, i) => `<option value="${i}">${r.name || `Region ${i + 1}`} (${r.w}×${r.h})</option>`).join('');
    if (_sheetRegions[prev]) sel.value = prev;
  }
  const list = document.getElementById('sheetRegionsList');
  if (list) {
    list.innerHTML = _sheetRegions.length ? _sheetRegions.map((r, i) => `
      <div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px solid #222;">
        <span>${r.name || `Region ${i + 1}`}</span><span style="color:#888;">${r.x},${r.y} ${r.w}×${r.h}</span>
      </div>`).join('') : '<div style="color:#888;">No regions sliced yet.</div>';
  }
  drawSheet();
}

function sliceGrid() {
  if (!_currentSheet) return;
  const cols = Math.max(1, parseInt(document.getElementById('sheetCols').value) || 1);
  const rows = Math.max(1, parseInt(document.getElementById('sheetRows').value) || 1);
  const w = Math.floor(_currentSheet.width / cols);
  const h = Math.floor(_currentSheet.height / rows);
  _sheetRegions = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      _sheetRegions.push({ x: c * w, y: r * h, w, h, name: `r${r + 1}c${c + 1}` });
    }
  }
  refreshSheetRegionsUI();
}

async function assignSelectedRegion() {
  if (!_currentSheet) return;
  const idx = parseInt(document.getElementById('sheetRegionSelect').value);
  const region = _sheetRegions[idx];
  const partKey = document.getElementById('sheetAssignPartSelect').value;
  if (!region || !partKey) return;
  const name = document.getElementById('sheetRegionName').value.trim() || region.name || `region-${idx + 1}`;
  region.name = name;

  const c = document.createElement('canvas');
  c.width = region.w;
  c.height = region.h;
  c.getContext('2d').drawImage(_currentSheet.img, region.x, region.y, region.w, region.h, 0, 0, region.w, region.h);
  const src = c.toDataURL('image/png');
  await assignPartImage(partKey, src, name);
  refreshSheetRegionsUI();
}

export function init(state, callbacks = {}) {
  _state = state;
  _callbacks = callbacks;
  if (_initialized) { refreshPartSelects(); return; }
  _initialized = true;

  ensurePartUI();

  document.getElementById('textureUploadBtn')?.addEventListener('click', () => document.getElementById('textureUploadInput').click());
  document.getElementById('textureUploadInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const src = await readFileAsDataURL(file);
    const partKey = document.getElementById('texturePartSelect').value;
    if (partKey) await assignPartImage(partKey, src, file.name.replace(/\.[^.]+$/, ''));
    e.target.value = '';
  });

  document.getElementById('textureClearBtn')?.addEventListener('click', async () => {
    const bodyType = _state.meta.bodyType;
    const partKey = document.getElementById('texturePartSelect').value;
    const custom = getCustomParts(bodyType);
    delete custom[partKey];
    await loadCustomParts(bodyType, custom);
    refreshPartSelects();
    _callbacks?.onChange?.();
  });

  document.getElementById('texturePartSelect')?.addEventListener('change', syncTextureControls);
  document.getElementById('texturePivotY')?.addEventListener('input', e => updateCurrentPartMeta({ pivotY: parseInt(e.target.value) || 0 }));
  document.getElementById('textureScale')?.addEventListener('input', e => updateCurrentPartMeta({ scale: (parseInt(e.target.value) || 100) / 100 }));
  document.getElementById('textureOffsetX')?.addEventListener('input', e => updateCurrentPartMeta({ offsetX: parseInt(e.target.value) || 0 }));
  document.getElementById('textureOffsetY')?.addEventListener('input', e => updateCurrentPartMeta({ offsetY: parseInt(e.target.value) || 0 }));
  document.getElementById('textureRotation')?.addEventListener('input', e => updateCurrentPartMeta({ rotation: parseInt(e.target.value) || 0 }));

  // Sprite sheet
  document.getElementById('spriteSheetUploadBtn')?.addEventListener('click', () => document.getElementById('spriteSheetUploadInput').click());
  document.getElementById('spriteSheetUploadInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const src = await readFileAsDataURL(file);
    const img = await loadImage(src);
    _currentSheet = { src, name: file.name, width: img.naturalWidth, height: img.naturalHeight, img };
    _state.sprite.sheet = { src, name: file.name, width: img.naturalWidth, height: img.naturalHeight };
    _sheetRegions = [];
    refreshSheetRegionsUI();
    e.target.value = '';
  });
  document.getElementById('spriteSheetClearBtn')?.addEventListener('click', () => {
    _currentSheet = null;
    _sheetRegions = [];
    _state.sprite.sheet = null;
    const canvas = document.getElementById('spriteSheetCanvas');
    if (canvas) { const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.width = 0; canvas.height = 0; }
    refreshSheetRegionsUI();
  });
  document.getElementById('sheetGridSliceBtn')?.addEventListener('click', sliceGrid);
  document.getElementById('sheetAssignBtn')?.addEventListener('click', assignSelectedRegion);
  document.getElementById('sheetRegionSelect')?.addEventListener('change', drawSheet);

  // Add manual rectangle selection by drag
  const canvas = document.getElementById('spriteSheetCanvas');
  let dragStart = null;
  canvas?.addEventListener('mousedown', (e) => {
    if (!_currentSheet) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    dragStart = { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  });
  window.addEventListener('mouseup', (e) => {
    if (!dragStart || !_currentSheet) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x2 = (e.clientX - rect.left) * scaleX;
    const y2 = (e.clientY - rect.top) * scaleY;
    const x = Math.max(0, Math.min(dragStart.x, x2));
    const y = Math.max(0, Math.min(dragStart.y, y2));
    const w = Math.min(_currentSheet.width - x, Math.abs(x2 - dragStart.x));
    const h = Math.min(_currentSheet.height - y, Math.abs(y2 - dragStart.y));
    dragStart = null;
    if (w > 4 && h > 4) {
      _sheetRegions.push({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), name: `region-${_sheetRegions.length + 1}` });
      refreshSheetRegionsUI();
      document.getElementById('sheetRegionSelect').value = String(_sheetRegions.length - 1);
      drawSheet();
    }
  });

  refreshPartSelects();
}

export function refresh() {
  if (!_state) return;
  ensurePartUI();
  refreshPartSelects();
  if (_state.sprite.sheet?.src && !_currentSheet) {
    loadImage(_state.sprite.sheet.src).then(img => {
      _currentSheet = { ..._state.sprite.sheet, img };
      refreshSheetRegionsUI();
    }).catch(() => {});
  } else {
    refreshSheetRegionsUI();
  }
}
