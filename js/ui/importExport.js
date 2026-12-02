import { state } from '../core/state.js';
import { render, drawCharacterFrame } from '../core/renderer.js';
import { loadCustomParts } from '../spriteLoader.js';

let callbacks = null;

export function initImportExport(state, cb) {
  callbacks = cb;
  
  // Import button
  document.getElementById('importBtn').addEventListener('click', () => {
    callbacks.onImport();
  });

  // File input change
  document.getElementById('importFile').addEventListener('change', (e) => {
    if (e.target.files[0]) {
      callbacks.onImportFile(e.target.files[0]);
      e.target.value = '';
    }
  });

  // Export button
  const exportBtn = document.getElementById('exportBtn');
  const exportMenu = document.getElementById('exportMenu');
  const exportDropdown = document.querySelector('.export-dropdown');

  exportBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    exportMenu.classList.toggle('open');
  });

  // Export options
  document.querySelectorAll('.export-option').forEach(btn => {
    btn.addEventListener('click', () => {
      const format = btn.getAttribute('data-format');
      callbacks.onExport(format);
      exportMenu.classList.remove('open');
    });
  });

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (exportDropdown && !exportDropdown.contains(e.target)) {
      exportMenu.classList.remove('open');
    }
  });
}

export function renderSavedList() {
  const list = document.getElementById('savedAnimList');
  if (!list) return;
  list.innerHTML = '';
  
  const saved = JSON.parse(localStorage.getItem('poseforge_anims') || '[]');
  if (saved.length === 0) {
    list.innerHTML = '<div class="empty-state">No saved animations yet</div>';
    return;
  }
  
  saved.forEach((anim, index) => {
    const item = document.createElement('div');
    item.className = 'sa-item';
    item.innerHTML = `
      <div class="sa-info">
        <span class="sa-name">${anim.name || 'Untitled'}</span>
        <span class="sa-meta">${anim.author || 'Unknown'} · ${anim.frames?.length || 0} frames</span>
      </div>
      <div class="sa-actions">
        <button class="sa-btn sa-edit edit" title="Edit">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button class="sa-btn sa-del delete" title="Delete">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            <line x1="10" y1="11" x2="10" y2="17"/>
            <line x1="14" y1="11" x2="14" y2="17"/>
          </svg>
        </button>
      </div>
    `;
    
    item.onclick = () => callbacks.onLoadSaved(index);
    item.querySelector('.edit').onclick = (e) => { e.stopPropagation(); callbacks.onEditSaved(index); };
    item.querySelector('.delete').onclick = (e) => { e.stopPropagation(); callbacks.onDeleteSaved(index); };
    list.appendChild(item);
  });
}

export function exportJSON() {
  const data = {
    name: state.meta.name || 'Untitled',
    author: state.meta.author || '',
    description: state.meta.description || '',
    category: state.meta.category || 'human',
    bodyType: state.meta.bodyType || 'adult-male',
    height: state.meta.height || 180,
    direction: state.meta.direction || 'left',
    frames: state.frames,
    bones: state.bones,
    constraints: state.constraints,
    spriteBox: state.spriteBox,
    sprite: state.sprite
  };
  downloadJSON(JSON.stringify(data, null, 2), (state.meta.name || 'animation').replace(/\s+/g, '_') + '.json');
}

export function exportPNG() {
  // Would render canvas to PNG - placeholder
  alert('PNG export not yet implemented in refactored version');
}

export function exportSpriteSheet() {
  const canvas = document.getElementById('mainCanvas');
  if (!canvas) return;

  const frameCount = state.frames.length;
  if (frameCount === 0) return;

  // Square cells sized to the character bounding box
  const frameSize = Math.max(state.spriteBox.width || 320, state.spriteBox.height || 375);
  // Grid: up to 5 columns, then wrap rows
  const cols = Math.min(frameCount, 5);
  const rows = Math.ceil(frameCount / cols);
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = frameSize * cols;
  exportCanvas.height = frameSize * rows;
  const ctx = exportCanvas.getContext('2d');

  const scale = frameSize / 520; // world units (±260 around pose origin) fit the cell

  // Draw each animation frame as the real (textured) character
  state.frames.forEach((frame, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    drawCharacterFrame(ctx, frame.nodes, state, {
      cx: col * frameSize + frameSize / 2,
      cy: row * frameSize + frameSize * 0.62,
      scale,
    });
  });

  // Optional frame labels (top-left of each cell)
  ctx.font = `${Math.round(frameSize * 0.045)}px monospace`;
  ctx.fillStyle = 'rgba(160,160,180,0.9)';
  state.frames.forEach((frame, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const label = frame.label || `Frame ${i + 1}`;
    ctx.fillText(label, col * frameSize + 10, row * frameSize + Math.round(frameSize * 0.05));
  });

  // Download PNG
  const name = (state.meta.name || 'spritesheet').replace(/\s+/g, '_');
  const link = document.createElement('a');
  link.download = name + '_sheet.png';
  link.href = exportCanvas.toDataURL('image/png');
  link.click();

  // Download companion atlas JSON (cell size, fps, frame order)
  const atlas = {
    image: name + '_sheet.png',
    frameSize: { w: frameSize, h: frameSize },
    grid: { cols, rows },
    fps: 12,
    direction: state.meta.direction || 'left',
    bodyType: state.meta.bodyType || null,
    frames: state.frames.map((f, i) => ({
      index: i,
      label: f.label || `frame_${i}`,
      cell: { x: (i % cols) * frameSize, y: Math.floor(i / cols) * frameSize }
    }))
  };
  downloadJSON(JSON.stringify(atlas, null, 2), name + '_sheet.json');
}

export function exportAPNG() {
  // For APNG export, we'd need a library like UPNG.js which is already loaded
  // This is a placeholder - full APNG requires frame timing data
  alert('APNG export requires additional implementation. Use Sprite Sheet for PNG export.');
}

function downloadJSON(content, filename) {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
