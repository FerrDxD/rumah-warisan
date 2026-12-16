import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  Helper                                                             */
/* ------------------------------------------------------------------ */

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture(w, h, draw, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = opts.aniso || 4;
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/*  Permukaan rumah                                                    */
/* ------------------------------------------------------------------ */

export function createFloorTexture(aniso) {
  return makeTexture(
    512,
    512,
    (ctx, w, h) => {
      const rand = rng(11);
      ctx.fillStyle = '#1c110b';
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const joint = (r % 2 === 0 ? 0.22 : 0.68) * w;
        const segments = [
          [0, joint],
          [joint, w - joint],
        ];
        let offset = 0;
        for (let s = 0; s < 2; s++) {
          const sw = segments[s][1];
          if (sw < 10) continue;
          const l = 20 + rand() * 10;
          const hue = 22 + rand() * 8;
          ctx.fillStyle = `hsl(${hue}, ${28 + rand() * 12}%, ${l}%)`;
          ctx.fillRect(offset + 2, r * rh + 2, sw - 4, rh - 4);
          // grain
          for (let g = 0; g < 16; g++) {
            const gy = r * rh + 5 + rand() * (rh - 10);
            ctx.strokeStyle = `rgba(${rand() > 0.5 ? '15,8,4' : '120,86,52'},${0.08 + rand() * 0.14})`;
            ctx.lineWidth = 1 + rand() * 1.5;
            ctx.beginPath();
            ctx.moveTo(offset + 3, gy);
            ctx.bezierCurveTo(
              offset + sw * 0.33,
              gy + (rand() - 0.5) * 9,
              offset + sw * 0.66,
              gy + (rand() - 0.5) * 9,
              offset + sw - 3,
              gy + (rand() - 0.5) * 5
            );
            ctx.stroke();
          }
          // knots
          if (rand() > 0.55) {
            const kx = offset + 20 + rand() * Math.max(10, sw - 40);
            const ky = r * rh + rh * (0.3 + rand() * 0.4);
            for (let k = 3; k >= 0; k--) {
              ctx.strokeStyle = `rgba(20,10,5,${0.12 + k * 0.07})`;
              ctx.lineWidth = 1.5;
              ellipse(ctx, kx, ky, 4 + k * 3, 2 + k * 1.6);
              ctx.stroke();
            }
          }
          // nails
          ctx.fillStyle = 'rgba(8,6,5,0.6)';
          [offset + 10, offset + sw - 10].forEach((nx) => {
            ellipse(ctx, nx, r * rh + rh * 0.25, 1.6, 1.6);
            ctx.fill();
            ellipse(ctx, nx, r * rh + rh * 0.75, 1.6, 1.6);
            ctx.fill();
          });
          offset += sw;
        }
        ctx.fillStyle = 'rgba(4,2,1,0.75)';
        ctx.fillRect(0, r * rh - 1.5, w, 3);
      }
      // dirt & wear
      for (let i = 0; i < 12; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const rad = 30 + rand() * 80;
        const gr = ctx.createRadialGradient(x, y, 2, x, y, rad);
        gr.addColorStop(0, 'rgba(8,5,3,0.24)');
        gr.addColorStop(1, 'rgba(8,5,3,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    },
    { aniso, repeat: [2.6, 3.0] }
  );
}

export function createWallTexture(aniso) {
  return makeTexture(
    512,
    512,
    (ctx, w, h) => {
      const rand = rng(23);
      ctx.fillStyle = '#7e7862';
      ctx.fillRect(0, 0, w, h);
      // plaster mottling
      for (let i = 0; i < 80; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 20 + rand() * 90;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const dark = rand() > 0.35;
        g.addColorStop(0, dark ? 'rgba(45,42,30,0.16)' : 'rgba(190,180,150,0.13)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // damp patches
      for (let i = 0; i < 9; i++) {
        const x = rand() * w;
        const y = h * (0.45 + rand() * 0.55);
        const r = 35 + rand() * 85;
        const g = ctx.createRadialGradient(x, y, 3, x, y, r);
        g.addColorStop(0, 'rgba(38,44,28,0.35)');
        g.addColorStop(0.65, 'rgba(52,50,32,0.18)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ellipse(ctx, x, y, r * (0.8 + rand() * 0.5), r);
        ctx.fill();
      }
      // vertical water streaks
      for (let i = 0; i < 16; i++) {
        const x = rand() * w;
        const y0 = rand() * h * 0.4;
        const len = 50 + rand() * 200;
        const gr = ctx.createLinearGradient(x, y0, x, y0 + len);
        gr.addColorStop(0, 'rgba(30,26,18,0.28)');
        gr.addColorStop(1, 'rgba(30,26,18,0)');
        ctx.strokeStyle = gr;
        ctx.lineWidth = 1 + rand() * 3;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x + (rand() - 0.5) * 8, y0 + len);
        ctx.stroke();
      }
      // cracks
      for (let i = 0; i < 5; i++) {
        let x = rand() * w;
        let y = rand() * h * 0.7;
        ctx.strokeStyle = 'rgba(20,17,12,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 8; s++) {
          x += (rand() - 0.5) * 28;
          y += 10 + rand() * 24;
          ctx.lineTo(x, y);
          if (rand() > 0.65) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + (rand() - 0.5) * 26, y + 8 + rand() * 12);
            ctx.moveTo(x, y);
          }
        }
        ctx.stroke();
      }
      // speckles
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = `rgba(${rand() > 0.5 ? '20,18,12' : '200,190,160'},${0.03 + rand() * 0.06})`;
        ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
      }
    },
    { aniso, repeat: [1, 1] }
  );
}

export function createWoodTexture(aniso, base = [26, 38, 22]) {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      const rand = rng(base[0] * 7 + 3);
      ctx.fillStyle = `hsl(${base[0]}, ${base[1]}%, ${base[2]}%)`;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const x = rand() * w;
        const light = rand() > 0.5;
        ctx.strokeStyle = light
          ? `rgba(160,110,64,${0.05 + rand() * 0.16})`
          : `rgba(10,5,2,${0.08 + rand() * 0.22})`;
        ctx.lineWidth = 0.6 + rand() * 2;
        ctx.beginPath();
        ctx.moveTo(x, -5);
        ctx.bezierCurveTo(
          x + (rand() - 0.5) * 18,
          h * 0.33,
          x + (rand() - 0.5) * 18,
          h * 0.66,
          x + (rand() - 0.5) * 10,
          h + 5
        );
        ctx.stroke();
      }
      for (let i = 0; i < 2; i++) {
        const x = rand() * w;
        const y = rand() * h;
        for (let k = 3; k >= 0; k--) {
          ctx.strokeStyle = `rgba(10,5,2,${0.15 + k * 0.08})`;
          ctx.lineWidth = 1.4;
          ellipse(ctx, x, y, 5 + k * 3, 3 + k * 4);
          ctx.stroke();
        }
      }
      // edge darkening
      const gr = ctx.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0.35)');
      gr.addColorStop(0.15, 'rgba(0,0,0,0)');
      gr.addColorStop(0.85, 'rgba(0,0,0,0)');
      gr.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    },
    { aniso, repeat: [1, 1] }
  );
}

export function createDoorTexture(aniso) {
  return makeTexture(512, 1024, (ctx, w, h) => {
    const rand = rng(71);
    // base wood
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#2c1a10');
    g.addColorStop(0.5, '#4a2c1a');
    g.addColorStop(1, '#2a180f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // planks
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(${rand() > 0.5 ? '0,0,0' : '160,110,60'},${0.05 + rand() * 0.07})`;
      ctx.fillRect(i * (w / 5), 0, w / 5, h);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(i * (w / 5), 0, 3, h);
    }
    // grain
    for (let i = 0; i < 140; i++) {
      const x = rand() * w;
      ctx.strokeStyle = `rgba(${rand() > 0.5 ? '10,5,2' : '150,98,54'},${0.06 + rand() * 0.15})`;
      ctx.lineWidth = 0.7 + rand() * 1.8;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rand() - 0.5) * 22, h * 0.3, x + (rand() - 0.5) * 22, h * 0.7, x + (rand() - 0.5) * 10, h);
      ctx.stroke();
    }
    const panel = (x, y, pw, ph) => {
      ctx.fillStyle = 'rgba(12,7,4,0.55)';
      ctx.fillRect(x - 12, y - 12, pw + 24, ph + 24);
      const pg = ctx.createLinearGradient(x, y, x + pw, y + ph);
      pg.addColorStop(0, '#3a2417');
      pg.addColorStop(0.5, '#523220');
      pg.addColorStop(1, '#2f1c12');
      ctx.fillStyle = pg;
      ctx.fillRect(x, y, pw, ph);
      ctx.strokeStyle = 'rgba(140,92,48,0.55)';
      ctx.lineWidth = 5;
      ctx.strokeRect(x + 8, y + 8, pw - 16, ph - 16);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
    };
    panel(62, 62, w - 124, 360);
    panel(62, 470, w - 124, 300);
    panel(62, 818, w - 124, 150);
    // carved ornament in upper panel
    ctx.save();
    ctx.translate(w / 2, 240);
    ctx.strokeStyle = 'rgba(20,12,8,0.75)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -80);
      ctx.bezierCurveTo(70 * s, -50, 92 * s, 10, 30 * s, 42);
      ctx.bezierCurveTo(0, 56, 0, 10, 30 * s, 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(58 * s, 76, 27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(150,100,54,0.4)';
      ctx.beginPath();
      ctx.arc(58 * s, 76, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ellipse(ctx, 0, -92, 16, 16);
    ctx.fillStyle = 'rgba(150,100,54,0.45)';
    ctx.fill();
    ctx.restore();
    // wood return at the top
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, w, 18);
    // scratches + grime
    for (let i = 0; i < 14; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.strokeStyle = `rgba(220,200,170,${0.08 + rand() * 0.12})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 90, y + (rand() - 0.5) * 30);
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 40 + rand() * 80;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(5,3,2,0.35)');
      gr.addColorStop(1, 'rgba(5,3,2,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, { aniso });
}

export function createRugTexture(aniso) {
  return makeTexture(
    512,
    768,
    (ctx, w, h) => {
      const rand = rng(88);
      ctx.fillStyle = '#3a1410';
      ctx.fillRect(0, 0, w, h);
      // border
      ctx.strokeStyle = '#b68a4c';
      ctx.lineWidth = 10;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.strokeStyle = '#1e0d0a';
      ctx.lineWidth = 5;
      ctx.strokeRect(32, 32, w - 64, h - 64);
      ctx.strokeStyle = '#8f6a3a';
      ctx.lineWidth = 2;
      ctx.strokeRect(44, 44, w - 88, h - 88);
      // repeat pattern field
      const x0 = 56;
      const y0 = 56;
      const fw = w - 112;
      const fh = h - 112;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, fw, fh);
      ctx.clip();
      // diamond lattice
      ctx.strokeStyle = 'rgba(190,146,84,0.3)';
      ctx.lineWidth = 2;
      const step = 64;
      for (let i = -fh; i < fw + fh; i += step) {
        ctx.beginPath();
        ctx.moveTo(x0 + i, y0);
        ctx.lineTo(x0 + i + fh, y0 + fh);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x0 + i, y0);
        ctx.lineTo(x0 + i - fh, y0 + fh);
        ctx.stroke();
      }
      // kawung / floral motifs
      let row = 0;
      for (let y = y0 + 38; y < y0 + fh; y += 76) {
        let col = 0;
        for (let x = x0 + 36 + (row % 2) * 40; x < x0 + fw; x += 80) {
          const pal = col % 3 === 0 ? '#c1975a' : col % 3 === 1 ? '#6f2a1e' : '#8e6a3e';
          ctx.fillStyle = pal;
          for (let k = 0; k < 4; k++) {
            const ang = (k * Math.PI) / 2 + Math.PI / 4;
            ellipse(ctx, x + Math.cos(ang) * 13, y + Math.sin(ang) * 13, 10, 5.5, ang);
            ctx.fill();
          }
          ctx.fillStyle = '#1c0b08';
          ellipse(ctx, x, y, 5, 5);
          ctx.fill();
          ctx.strokeStyle = 'rgba(210,170,108,0.55)';
          ctx.lineWidth = 1.4;
          ellipse(ctx, x, y, 23, 23);
          ctx.stroke();
          col++;
        }
        row++;
      }
      ctx.restore();
      // center medallion
      ctx.strokeStyle = 'rgba(200,158,92,0.55)';
      ctx.lineWidth = 3;
      ellipse(ctx, w / 2, h / 2, 110, 150);
      ctx.stroke();
      ellipse(ctx, w / 2, h / 2, 92, 128);
      ctx.stroke();
      // wear
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = `rgba(${rand() > 0.4 ? '0,0,0' : '200,180,140'},${0.02 + rand() * 0.07})`;
        ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3);
      }
      for (let i = 0; i < 10; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 30 + rand() * 90;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(0,0,0,0.22)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
    { aniso }
  );
}

/* ------------------------------------------------------------------ */
/*  Foto keluarga & kalender                                           */
/* ------------------------------------------------------------------ */

export function createPhotoTexture(aniso) {
  return makeTexture(512, 640, (ctx, w, h) => {
    const rand = rng(1997);
    // studio backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#6e5a3f');
    bg.addColorStop(0.62, '#57452f');
    bg.addColorStop(0.64, '#3f3222');
    bg.addColorStop(1, '#2a2016');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // soft studio glow
    const glow = ctx.createRadialGradient(256, 260, 20, 256, 260, 320);
    glow.addColorStop(0, 'rgba(220,190,140,0.35)');
    glow.addColorStop(1, 'rgba(220,190,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const face = (cx, cy, rx, ry, opts = {}) => {
      // neck
      ctx.fillStyle = '#96754f';
      rr(ctx, cx - rx * 0.34, cy + ry * 0.72, rx * 0.68, ry * 0.75, 8);
      ctx.fill();
      // head
      const fg = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.3, 3, cx, cy, rx * 1.25);
      fg.addColorStop(0, '#d9bd95');
      fg.addColorStop(0.6, '#b5946c');
      fg.addColorStop(1, '#7d6143');
      ctx.fillStyle = fg;
      ellipse(ctx, cx, cy, rx, ry);
      ctx.fill();
      // ears
      ctx.fillStyle = '#a78560';
      ellipse(ctx, cx - rx, cy + 2, rx * 0.15, ry * 0.24);
      ctx.fill();
      ellipse(ctx, cx + rx, cy + 2, rx * 0.15, ry * 0.24);
      ctx.fill();
      // hair
      ctx.fillStyle = '#1f1711';
      if (opts.hairStyle === 'father') {
        ctx.beginPath();
        ctx.ellipse(cx, cy - ry * 0.62, rx * 1.02, ry * 0.48, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - rx * 1.02, cy - ry * 0.62, rx * 0.2, ry * 0.5);
        ctx.fillRect(cx + rx * 0.82, cy - ry * 0.62, rx * 0.2, ry * 0.5);
      } else if (opts.hairStyle === 'mother') {
        ctx.beginPath();
        ctx.ellipse(cx, cy - ry * 0.25, rx * 1.13, ry * 0.98, 0, Math.PI * 0.86, Math.PI * 2.14);
        ctx.fill();
        ellipse(ctx, cx, cy - ry * 1.12, rx * 0.56, ry * 0.36);
        ctx.fill();
      } else if (opts.hairStyle === 'boy') {
        ctx.beginPath();
        ctx.ellipse(cx, cy - ry * 0.48, rx * 1.04, ry * 0.56, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - rx * 1.04, cy - ry * 0.48, rx * 0.18, ry * 0.3);
        ctx.fillRect(cx + rx * 0.86, cy - ry * 0.48, rx * 0.18, ry * 0.3);
      } else {
        ctx.beginPath();
        ctx.ellipse(cx, cy - ry * 0.32, rx * 1.18, ry * 1.02, 0, Math.PI * 0.82, Math.PI * 2.18);
        ctx.fill();
        ellipse(ctx, cx - rx * 1.1, cy + ry * 0.38, rx * 0.34, ry * 0.62, -0.25);
        ctx.fill();
        ellipse(ctx, cx + rx * 1.1, cy + ry * 0.38, rx * 0.34, ry * 0.62, 0.25);
        ctx.fill();
      }
      // brows
      ctx.strokeStyle = 'rgba(30,20,14,0.75)';
      ctx.lineWidth = Math.max(2, rx * 0.07);
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.55, cy - ry * 0.18);
      ctx.lineTo(cx - rx * 0.16, cy - ry * 0.23);
      ctx.moveTo(cx + rx * 0.55, cy - ry * 0.18);
      ctx.lineTo(cx + rx * 0.16, cy - ry * 0.23);
      ctx.stroke();
      // eye sockets
      ctx.fillStyle = 'rgba(35,24,16,0.82)';
      ellipse(ctx, cx - rx * 0.36, cy - ry * 0.04, rx * 0.19, ry * 0.1);
      ctx.fill();
      ellipse(ctx, cx + rx * 0.36, cy - ry * 0.04, rx * 0.19, ry * 0.1);
      ctx.fill();
      ctx.fillStyle = 'rgba(235,220,190,0.75)';
      ellipse(ctx, cx - rx * 0.36, cy - ry * 0.045, rx * 0.055, ry * 0.045);
      ctx.fill();
      ellipse(ctx, cx + rx * 0.36, cy - ry * 0.045, rx * 0.055, ry * 0.045);
      ctx.fill();
      // nose
      ctx.strokeStyle = 'rgba(70,48,30,0.55)';
      ctx.lineWidth = Math.max(1.6, rx * 0.05);
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry * 0.02);
      ctx.lineTo(cx - rx * 0.08, cy + ry * 0.28);
      ctx.quadraticCurveTo(cx, cy + ry * 0.35, cx + rx * 0.12, cy + ry * 0.27);
      ctx.stroke();
      // mouth
      ctx.strokeStyle = opts.smile ? 'rgba(70,28,22,0.85)' : 'rgba(55,25,18,0.9)';
      ctx.lineWidth = Math.max(2, rx * 0.08);
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.28, cy + ry * 0.55);
      if (opts.smile) {
        ctx.quadraticCurveTo(cx, cy + ry * 0.68, cx + rx * 0.28, cy + ry * 0.55);
      } else {
        ctx.quadraticCurveTo(cx, cy + ry * 0.58, cx + rx * 0.28, cy + ry * 0.55);
      }
      ctx.stroke();
      // cheek shading
      ctx.fillStyle = 'rgba(80,45,25,0.16)';
      ellipse(ctx, cx - rx * 0.55, cy + ry * 0.3, rx * 0.25, ry * 0.22);
      ctx.fill();
      ellipse(ctx, cx + rx * 0.58, cy + ry * 0.32, rx * 0.22, ry * 0.2);
      ctx.fill();
    };

    const batikShirt = (x0, y0, x1, y1, base, accent) => {
      const gr = ctx.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, base);
      gr.addColorStop(1, '#1e140d');
      ctx.fillStyle = gr;
      rr(ctx, x0, y0, x1 - x0, y1 - y0, 26);
      ctx.fill();
      ctx.save();
      rr(ctx, x0, y0, x1 - x0, y1 - y0, 26);
      ctx.clip();
      ctx.strokeStyle = accent;
      ctx.fillStyle = accent;
      ctx.lineWidth = 2;
      for (let y = y0 + 18; y < y1; y += 26) {
        for (let x = x0 + 14 + ((Math.round(y / 26) % 2) * 13); x < x1; x += 28) {
          ctx.globalAlpha = 0.35;
          ellipse(ctx, x, y, 6, 3.2, Math.PI / 4);
          ctx.fill();
          ellipse(ctx, x, y, 6, 3.2, -Math.PI / 4);
          ctx.fill();
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    // Father
    ctx.fillStyle = '#5d4a32';
    ellipse(ctx, 156, 560, 96, 24);
    ctx.fill();
    batikShirt(66, 272, 246, 600, '#4e3320', '#c39a5c');
    // collar
    ctx.fillStyle = '#d0b38b';
    ctx.beginPath();
    ctx.moveTo(156, 276);
    ctx.lineTo(128, 312);
    ctx.lineTo(156, 324);
    ctx.lineTo(184, 312);
    ctx.closePath();
    ctx.fill();
    face(156, 222, 40, 50, { hairStyle: 'father' });
    // peci
    ctx.fillStyle = '#14100d';
    rr(ctx, 116, 166, 80, 36, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(120, 172, 72, 5);

    // Mother
    ctx.fillStyle = '#5d4a32';
    ellipse(ctx, 362, 570, 84, 22);
    ctx.fill();
    batikShirt(280, 286, 444, 600, '#3a1e1c', '#b68a5a');
    // kebaya wrap
    ctx.fillStyle = '#57231f';
    ctx.beginPath();
    ctx.moveTo(300, 292);
    ctx.lineTo(424, 292);
    ctx.lineTo(444, 490);
    ctx.lineTo(280, 490);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,140,86,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(362, 300);
    ctx.lineTo(346, 486);
    ctx.stroke();
    ctx.fillStyle = '#c9a15e';
    ellipse(ctx, 362, 330, 7, 7);
    ctx.fill();
    face(362, 238, 35, 45, { hairStyle: 'mother', smile: true });
    // sanggul ornament
    ctx.fillStyle = 'rgba(210,170,100,0.8)';
    for (let i = 0; i < 4; i++) {
      ellipse(ctx, 336 + i * 17, 190, 3, 3);
      ctx.fill();
    }

    // Boy
    batikShirt(190, 398, 268, 610, '#3f3422', '#c9a468');
    ctx.fillStyle = '#d0b38b';
    ctx.beginPath();
    ctx.moveTo(229, 400);
    ctx.lineTo(213, 425);
    ctx.lineTo(229, 432);
    ctx.lineTo(245, 425);
    ctx.closePath();
    ctx.fill();
    face(229, 350, 27, 33, { hairStyle: 'boy' });

    // Girl
    batikShirt(252, 410, 336, 612, '#4a2422', '#cfa36a');
    face(294, 362, 26, 32, { hairStyle: 'girl', smile: true });

    // Waist sashes
    ctx.fillStyle = '#1c120c';
    ctx.fillRect(190, 528, 80, 16);
    ctx.fillStyle = '#b68a4c';
    ctx.fillRect(190, 531, 80, 4);
    ctx.fillStyle = '#1c120c';
    ctx.fillRect(252, 538, 86, 16);
    ctx.fillStyle = '#b68a4c';
    ctx.fillRect(252, 541, 86, 4);

    // Scratched-out faces (especially the girl)
    const scratch = (cx, cy, rx, ry, n, alpha) => {
      ctx.strokeStyle = `rgba(232,220,196,${alpha})`;
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        ctx.lineWidth = 1.2 + rand() * 2.2;
        const x1 = cx + (rand() - 0.5) * rx * 2;
        const y1 = cy + (rand() - 0.5) * ry * 2;
        const x2 = cx + (rand() - 0.5) * rx * 2;
        const y2 = cy + (rand() - 0.5) * ry * 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx + (rand() - 0.5) * rx, cy + (rand() - 0.5) * ry, x2, y2);
        ctx.stroke();
      }
    };
    scratch(294, 362, 22, 28, 20, 0.7);
    scratch(229, 350, 18, 23, 7, 0.38);
    scratch(156, 222, 25, 30, 5, 0.28);
    scratch(362, 238, 22, 28, 7, 0.36);

    // Long scratch across the print
    ctx.strokeStyle = 'rgba(240,232,212,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(330, 64);
    ctx.bezierCurveTo(360, 200, 300, 360, 380, 560);
    ctx.stroke();

    // Caption
    ctx.save();
    ctx.translate(256, 606);
    ctx.rotate(-0.012);
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillStyle = 'rgba(238,222,190,0.78)';
    ctx.textAlign = 'center';
    ctx.fillText('Keluarga Kami — 1997', 0, 0);
    ctx.restore();

    // Sepia + grain
    ctx.fillStyle = 'rgba(106,72,36,0.15)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,235,200' : '20,12,6'},${0.02 + rand() * 0.08})`;
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
    }
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = `rgba(240,225,195,${0.05 + rand() * 0.1})`;
      ctx.lineWidth = 1;
      const x = rand() * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (rand() - 0.5) * 20, h);
      ctx.stroke();
    }
    // vignette
    const v = ctx.createRadialGradient(256, 300, 160, 256, 320, 420);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(0.7, 'rgba(20,12,6,0.35)');
    v.addColorStop(1, 'rgba(10,6,3,0.85)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  }, { aniso });
}

export function createCalendarTexture(aniso) {
  return makeTexture(640, 800, (ctx, w, h) => {
    const rand = rng(1113);
    // paper
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d5c9aa');
    g.addColorStop(0.5, '#c8bb9b');
    g.addColorStop(1, '#ad9f80');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // stains
    for (let i = 0; i < 14; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 30 + rand() * 100;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(78,56,28,0.18)');
      gr.addColorStop(1, 'rgba(78,56,28,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // header
    ctx.fillStyle = '#6a1712';
    ctx.fillRect(36, 34, w - 72, 82);
    ctx.fillStyle = '#e7d8b8';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NOVEMBER 1998', w / 2, 77);
    // day names
    const days = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];
    const x0 = 36;
    const cellW = (w - 72) / 7;
    const gridTop = 142;
    const cellH = 74;
    ctx.font = 'bold 23px Georgia, serif';
    days.forEach((d, i) => {
      ctx.fillStyle = i === 0 ? '#8a1d15' : '#302720';
      ctx.fillText(d, x0 + i * cellW + cellW / 2, gridTop + 18);
    });
    ctx.strokeStyle = 'rgba(50,38,26,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, gridTop + 36);
    ctx.lineTo(w - x0, gridTop + 36);
    ctx.stroke();
    // dates (1 Nov 1998 = Sunday)
    ctx.font = '30px Georgia, serif';
    ctx.textBaseline = 'middle';
    for (let d = 1; d <= 30; d++) {
      const idx = d - 1;
      const col = idx % 7;
      const row = Math.floor(idx / 7);
      const cx = x0 + col * cellW + cellW / 2;
      const cy = gridTop + 36 + row * cellH + cellH / 2 - 4;
      ctx.fillStyle = col === 0 ? '#8a1d15' : '#2d2620';
      ctx.fillText(String(d), cx, cy);
    }
    // faint grid lines
    ctx.strokeStyle = 'rgba(60,45,30,0.14)';
    ctx.lineWidth = 1;
    for (let r = 0; r <= 5; r++) {
      ctx.beginPath();
      ctx.moveTo(x0, gridTop + 36 + r * cellH);
      ctx.lineTo(w - x0, gridTop + 36 + r * cellH);
      ctx.stroke();
    }
    // red circle around 13
    const cx13 = x0 + 5 * cellW + cellW / 2;
    const cy13 = gridTop + 36 + 1 * cellH + cellH / 2 - 4;
    ctx.strokeStyle = 'rgba(158,22,16,0.9)';
    ctx.lineWidth = 5;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(cx13 + rand() * 3, cy13 + rand() * 2, 31 + rand() * 4, 26 + rand() * 4, rand() * 0.3 - 0.15, 0.2, Math.PI * 2 + 0.15);
      ctx.stroke();
    }
    // handwritten notes
    ctx.fillStyle = 'rgba(120,18,14,0.92)';
    ctx.font = 'italic 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('13 November — malam itu', w / 2, gridTop + 36 + 5 * cellH + 26);
    ctx.fillStyle = 'rgba(35,26,20,0.9)';
    ctx.save();
    ctx.translate(w / 2, gridTop + 36 + 5 * cellH + 68);
    ctx.rotate(-0.02);
    ctx.font = 'italic 31px Georgia, serif';
    ctx.fillText('"dia kembali untuk mengambilnya"', 0, 0);
    ctx.restore();
    // little hand-drawn arrow from note to circle
    ctx.strokeStyle = 'rgba(120,18,14,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx13 + 40, cy13 + 26);
    ctx.quadraticCurveTo(cx13 + 82, cy13 + 90, cx13 + 34, gridTop + 36 + 5 * cellH + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx13 + 34, gridTop + 36 + 5 * cellH + 8);
    ctx.lineTo(cx13 + 46, gridTop + 36 + 5 * cellH - 4);
    ctx.moveTo(cx13 + 34, gridTop + 36 + 5 * cellH + 8);
    ctx.lineTo(cx13 + 22, gridTop + 36 + 5 * cellH - 6);
    ctx.stroke();
    // tape corners
    ctx.fillStyle = 'rgba(225,214,178,0.55)';
    ctx.save();
    ctx.translate(40, 28);
    ctx.rotate(-0.6);
    ctx.fillRect(-34, -11, 68, 22);
    ctx.restore();
    ctx.save();
    ctx.translate(w - 40, 28);
    ctx.rotate(0.6);
    ctx.fillRect(-34, -11, 68, 22);
    ctx.restore();
    // fold/crease
    ctx.strokeStyle = 'rgba(60,45,28,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 400);
    ctx.lineTo(w, 402);
    ctx.stroke();
    // edge darkening
    const v = ctx.createRadialGradient(w / 2, h / 2, 200, w / 2, h / 2, 520);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(20,12,6,0.5)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  }, { aniso });
}

/* ------------------------------------------------------------------ */
/*  Dekorasi budaya                                                    */
/* ------------------------------------------------------------------ */

export function createWayangTexture(aniso) {
  return makeTexture(512, 640, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2c1c11');
    g.addColorStop(1, '#120b07');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // gold border
    ctx.strokeStyle = '#a9803f';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = 'rgba(169,128,63,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    // gunungan
    ctx.beginPath();
    ctx.moveTo(256, 50);
    ctx.bezierCurveTo(360, 150, 430, 280, 410, 400);
    ctx.bezierCurveTo(396, 480, 330, 560, 256, 610);
    ctx.bezierCurveTo(182, 560, 116, 480, 102, 400);
    ctx.bezierCurveTo(82, 280, 152, 150, 256, 50);
    ctx.closePath();
    const gg = ctx.createLinearGradient(0, 60, 0, 600);
    gg.addColorStop(0, '#3a2917');
    gg.addColorStop(1, '#0d0906');
    ctx.fillStyle = gg;
    ctx.fill();
    ctx.strokeStyle = '#c49a54';
    ctx.lineWidth = 5;
    ctx.stroke();
    // ornaments inside gunungan
    ctx.strokeStyle = 'rgba(196,154,84,0.55)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 7; i++) {
      const yy = 140 + i * 62;
      const ww = 40 + Math.sin((i + 1) * 0.9) * 28 + i * 8;
      ctx.beginPath();
      ctx.moveTo(256, yy);
      ctx.bezierCurveTo(256 - ww, yy + 10, 256 - ww * 0.8, yy + 46, 256 - 14, yy + 40);
      ctx.moveTo(256, yy);
      ctx.bezierCurveTo(256 + ww, yy + 10, 256 + ww * 0.8, yy + 46, 256 + 14, yy + 40);
      ctx.stroke();
    }
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const rx = 168 + Math.sin(i * 2.1) * 10;
      const ry = 240 + Math.cos(i * 1.7) * 20;
      ctx.fillStyle = 'rgba(196,154,84,0.55)';
      ctx.beginPath();
      ctx.arc(256 + Math.cos(a) * rx * 0.68, 330 + Math.sin(a) * ry * 0.86, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // puppet silhouette
    ctx.fillStyle = '#090605';
    ctx.strokeStyle = '#c49a54';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    // torso
    ctx.beginPath();
    ctx.moveTo(256, 286);
    ctx.lineTo(292, 318);
    ctx.lineTo(282, 420);
    ctx.lineTo(256, 452);
    ctx.lineTo(230, 420);
    ctx.lineTo(220, 318);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // head + crown
    ctx.beginPath();
    ctx.moveTo(256, 216);
    ctx.bezierCurveTo(284, 220, 292, 250, 272, 272);
    ctx.lineTo(264, 292);
    ctx.lineTo(248, 292);
    ctx.lineTo(240, 272);
    ctx.bezierCurveTo(220, 250, 228, 220, 256, 216);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // long nose
    ctx.beginPath();
    ctx.moveTo(248, 250);
    ctx.lineTo(204, 266);
    ctx.lineTo(247, 270);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // crown
    ctx.beginPath();
    ctx.moveTo(236, 226);
    ctx.lineTo(224, 186);
    ctx.lineTo(246, 202);
    ctx.lineTo(256, 172);
    ctx.lineTo(266, 202);
    ctx.lineTo(288, 186);
    ctx.lineTo(276, 226);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d2ab62';
    ctx.stroke();
    // arms (thin, angular)
    ctx.strokeStyle = '#090605';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(224, 314);
    ctx.lineTo(150, 360);
    ctx.lineTo(112, 320);
    ctx.lineTo(100, 350);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(288, 314);
    ctx.lineTo(372, 336);
    ctx.lineTo(430, 290);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(196,154,84,0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(224, 308);
    ctx.lineTo(148, 352);
    ctx.lineTo(114, 313);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(288, 308);
    ctx.lineTo(370, 330);
    ctx.lineTo(426, 286);
    ctx.stroke();
    // legs / kain
    ctx.fillStyle = '#0c0806';
    ctx.beginPath();
    ctx.moveTo(230, 442);
    ctx.lineTo(282, 442);
    ctx.lineTo(318, 586);
    ctx.lineTo(266, 566);
    ctx.lineTo(256, 598);
    ctx.lineTo(240, 566);
    ctx.lineTo(198, 588);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(196,154,84,0.6)';
    ctx.lineWidth = 3;
    ctx.stroke();
    // shadow play rods
    ctx.strokeStyle = 'rgba(210,170,100,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 452);
    ctx.lineTo(256, 630);
    ctx.moveTo(224, 314);
    ctx.lineTo(150, 580);
    ctx.moveTo(288, 314);
    ctx.lineTo(370, 580);
    ctx.stroke();
    // vignette / smoke
    const v = ctx.createRadialGradient(256, 320, 120, 256, 320, 400);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  }, { aniso });
}

export function createMaskTexture(aniso) {
  return makeTexture(384, 480, (ctx, w, h) => {
    // crown / hiasan kepala
    ctx.fillStyle = '#c79a47';
    ctx.strokeStyle = '#4a2c12';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(112, 148);
    ctx.lineTo(86, 66);
    ctx.lineTo(142, 104);
    ctx.lineTo(192, 26);
    ctx.lineTo(242, 104);
    ctx.lineTo(298, 66);
    ctx.lineTo(272, 148);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7a1e13';
    [[192, 84], [130, 110], [254, 110]].forEach(([x, y]) => {
      ellipse(ctx, x, y, 13, 16);
      ctx.fill();
      ctx.stroke();
    });
    // face
    const fg = ctx.createRadialGradient(175, 230, 10, 192, 270, 170);
    fg.addColorStop(0, '#d0562c');
    fg.addColorStop(0.55, '#9c2d17');
    fg.addColorStop(1, '#51140c');
    ctx.fillStyle = fg;
    ctx.strokeStyle = '#3c1409';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(192, 126);
    ctx.bezierCurveTo(310, 130, 322, 270, 280, 356);
    ctx.bezierCurveTo(252, 412, 218, 446, 192, 452);
    ctx.bezierCurveTo(166, 446, 132, 412, 104, 356);
    ctx.bezierCurveTo(62, 270, 74, 130, 192, 126);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // forehead gold ornaments
    ctx.strokeStyle = '#e6bb63';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(150, 174);
    ctx.quadraticCurveTo(192, 150, 234, 174);
    ctx.moveTo(164, 194);
    ctx.quadraticCurveTo(192, 178, 220, 194);
    ctx.stroke();
    ctx.fillStyle = '#e6bb63';
    ellipse(ctx, 192, 160, 7, 7);
    ctx.fill();
    // eyebrows
    ctx.strokeStyle = '#1b0905';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(112, 220);
    ctx.quadraticCurveTo(144, 200, 174, 214);
    ctx.moveTo(272, 220);
    ctx.quadraticCurveTo(240, 200, 210, 214);
    ctx.stroke();
    // eyes
    const eye = (cx, dir) => {
      ctx.fillStyle = '#f1e7d2';
      ctx.strokeStyle = '#1b0905';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 34, 246);
      ctx.quadraticCurveTo(cx, 226, cx + 34, 246);
      ctx.quadraticCurveTo(cx, 270, cx - 34, 246);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#140805';
      ellipse(ctx, cx + dir * 4, 247, 12, 13);
      ctx.fill();
      ctx.fillStyle = '#f3d27a';
      ellipse(ctx, cx + dir * 4 - 4, 243, 3, 3);
      ctx.fill();
    };
    eye(146, 1);
    eye(238, -1);
    // nose
    ctx.fillStyle = '#701c10';
    ctx.strokeStyle = '#3c1409';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(192, 232);
    ctx.bezierCurveTo(180, 284, 166, 304, 164, 318);
    ctx.bezierCurveTo(180, 334, 204, 334, 220, 318);
    ctx.bezierCurveTo(218, 304, 204, 284, 192, 232);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // cheeks
    ctx.fillStyle = 'rgba(240,190,90,0.5)';
    ellipse(ctx, 108, 310, 20, 14, -0.4);
    ctx.fill();
    ellipse(ctx, 276, 310, 20, 14, 0.4);
    ctx.fill();
    // grinning mouth
    ctx.fillStyle = '#250805';
    ctx.strokeStyle = '#2b0c07';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(108, 352);
    ctx.quadraticCurveTo(192, 374, 276, 352);
    ctx.quadraticCurveTo(240, 414, 192, 414);
    ctx.quadraticCurveTo(144, 414, 108, 352);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // teeth
    ctx.fillStyle = '#e9ddc2';
    for (let i = 0; i < 8; i++) {
      const x = 130 + i * 16.5;
      const y = 360 + Math.sin((i / 7) * Math.PI) * 3;
      rr(ctx, x, y, 13, 18, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#d7b05a';
    ctx.beginPath();
    ctx.moveTo(128, 380);
    ctx.lineTo(140, 414);
    ctx.lineTo(150, 388);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(256, 380);
    ctx.lineTo(244, 414);
    ctx.lineTo(234, 388);
    ctx.closePath();
    ctx.fill();
    // ear ornaments
    ctx.fillStyle = '#c79a47';
    ctx.strokeStyle = '#4a2c12';
    ctx.lineWidth = 4;
    for (const sx of [-1, 1]) {
      const ex = 192 + sx * 118;
      ellipse(ctx, ex, 290, 17, 34, sx * 0.2);
      ctx.fill();
      ctx.stroke();
      ellipse(ctx, ex, 344, 12, 16);
      ctx.fill();
      ctx.stroke();
    }
    // wood cracks
    ctx.strokeStyle = 'rgba(20,8,4,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 250);
    ctx.lineTo(122, 280);
    ctx.lineTo(112, 318);
    ctx.moveTo(300, 236);
    ctx.lineTo(278, 268);
    ctx.stroke();
  }, { aniso });
}

export function createClockFaceTexture(aniso) {
  return makeTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = 128;
    const cy = 128;
    const g = ctx.createRadialGradient(110, 105, 10, 128, 128, 122);
    g.addColorStop(0, '#e0d2ac');
    g.addColorStop(1, '#9d8e6c');
    ctx.fillStyle = g;
    ellipse(ctx, cx, cy, 122, 122);
    ctx.fill();
    ctx.strokeStyle = '#2a1a10';
    ctx.lineWidth = 9;
    ellipse(ctx, cx, cy, 122, 122);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,40,22,0.55)';
    ctx.lineWidth = 2;
    ellipse(ctx, cx, cy, 108, 108);
    ctx.stroke();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r1 = i % 5 === 0 ? 96 : 102;
      ctx.strokeStyle = 'rgba(30,20,12,0.8)';
      ctx.lineWidth = i % 5 === 0 ? 4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * 108, cy + Math.sin(a) * 108);
      ctx.stroke();
    }
    ctx.fillStyle = '#2a1c12';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12', cx, cy - 76);
    ctx.fillText('3', cx + 78, cy);
    ctx.fillText('6', cx, cy + 78);
    ctx.fillText('9', cx - 78, cy);
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillStyle = 'rgba(50,34,20,0.75)';
    ctx.fillText('Bandung', cx, cy + 46);
    // hands (03:07)
    const drawHand = (angle, len, width) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = '#1a110b';
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, -len);
      ctx.stroke();
      ctx.restore();
    };
    drawHand(((3 + 7 / 60) / 12) * Math.PI * 2, 56, 8);
    drawHand((7 / 60) * Math.PI * 2, 86, 5);
    ctx.fillStyle = '#3a2414';
    ellipse(ctx, cx, cy, 8, 8);
    ctx.fill();
    // crack
    ctx.strokeStyle = 'rgba(30,20,12,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(38, 78);
    ctx.lineTo(88, 100);
    ctx.lineTo(104, 82);
    ctx.stroke();
  }, { aniso });
}

/* ------------------------------------------------------------------ */
/*  Jendela malam & hujan                                              */
/* ------------------------------------------------------------------ */

export function createNightWindowTexture(aniso) {
  return makeTexture(512, 640, (ctx, w, h) => {
    const rand = rng(303);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#071120');
    sky.addColorStop(0.55, '#132437');
    sky.addColorStop(1, '#0a131c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // moon & glow
    const mg = ctx.createRadialGradient(140, 150, 10, 140, 150, 150);
    mg.addColorStop(0, 'rgba(190,215,240,0.6)');
    mg.addColorStop(0.25, 'rgba(130,165,200,0.22)');
    mg.addColorStop(1, 'rgba(80,110,150,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, 420, 380);
    ctx.fillStyle = '#c9d5de';
    ellipse(ctx, 140, 150, 32, 32);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,140,160,0.35)';
    ellipse(ctx, 128, 140, 9, 7);
    ctx.fill();
    ellipse(ctx, 152, 164, 12, 9);
    ctx.fill();
    // clouds
    for (let i = 0; i < 12; i++) {
      const x = rand() * w;
      const y = 40 + rand() * 220;
      const rx = 80 + rand() * 140;
      const ry = 14 + rand() * 26;
      const cg = ctx.createRadialGradient(x, y, 2, x, y, rx);
      cg.addColorStop(0, 'rgba(8,14,24,0.55)');
      cg.addColorStop(1, 'rgba(8,14,24,0)');
      ctx.fillStyle = cg;
      ellipse(ctx, x, y, rx, ry);
      ctx.fill();
    }
    // distant dead trees
    const branch = (x, y, ang, len, width, depth) => {
      if (depth <= 0 || len < 4) return;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len;
      ctx.strokeStyle = 'rgba(4,8,10,0.95)';
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(ang + 0.25) * len * 0.5,
        y + Math.sin(ang + 0.25) * len * 0.5,
        nx,
        ny
      );
      ctx.stroke();
      const n = 2 + (rand() > 0.6 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        branch(nx, ny, ang + (rand() - 0.5) * 1.5, len * (0.55 + rand() * 0.2), width * 0.62, depth - 1);
      }
    };
    branch(40, 640, -1.35, 150, 22, 6);
    branch(470, 640, -1.85, 130, 18, 5);
    branch(30, 500, -0.75, 90, 10, 5);
    // ground & mist
    const fg = ctx.createLinearGradient(0, 480, 0, h);
    fg.addColorStop(0, 'rgba(20,34,42,0)');
    fg.addColorStop(0.5, 'rgba(38,56,64,0.55)');
    fg.addColorStop(1, 'rgba(6,10,12,0.95)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 460, w, 180);
    ctx.fillStyle = '#040708';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(90, 548);
    ctx.lineTo(170, 568);
    ctx.lineTo(240, 552);
    ctx.lineTo(330, 570);
    ctx.lineTo(420, 550);
    ctx.lineTo(512, 564);
    ctx.lineTo(512, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();
    // rain streaks
    ctx.strokeStyle = 'rgba(175,200,225,0.22)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 110; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 24 + rand() * 20);
      ctx.stroke();
    }
    // glass grime
    for (let i = 0; i < 30; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 10 + rand() * 40;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(180,190,180,0.08)');
      gr.addColorStop(1, 'rgba(180,190,180,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, { aniso });
}

export function createRainTexture() {
  return makeTexture(
    128,
    512,
    (ctx, w, h) => {
      const rand = rng(77);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const len = 30 + rand() * 70;
        const g = ctx.createLinearGradient(x, y, x - 8, y + len);
        g.addColorStop(0, 'rgba(190,215,245,0)');
        g.addColorStop(0.4, 'rgba(190,215,245,0.55)');
        g.addColorStop(1, 'rgba(190,215,245,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1 + rand() * 1.3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8, y + len);
        ctx.stroke();
      }
    },
    { repeat: [1, 2], linear: true }
  );
}

/* ------------------------------------------------------------------ */
/*  Kuntilanak                                                         */
/* ------------------------------------------------------------------ */

export function createGhostFaceTexture() {
  return makeTexture(256, 320, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // face base
    const fg = ctx.createRadialGradient(120, 130, 12, 128, 160, 150);
    fg.addColorStop(0, 'rgba(214,220,206,0.98)');
    fg.addColorStop(0.55, 'rgba(168,180,164,0.97)');
    fg.addColorStop(0.86, 'rgba(96,108,96,0.95)');
    fg.addColorStop(1, 'rgba(40,48,42,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(128, 26);
    ctx.bezierCurveTo(206, 28, 226, 106, 214, 178);
    ctx.bezierCurveTo(204, 240, 170, 288, 128, 300);
    ctx.bezierCurveTo(86, 288, 52, 240, 42, 178);
    ctx.bezierCurveTo(30, 106, 50, 28, 128, 26);
    ctx.closePath();
    ctx.fill();
    // hollow eyes
    const eye = (cx, cy) => {
      const eg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
      eg.addColorStop(0, 'rgba(0,0,0,1)');
      eg.addColorStop(0.62, 'rgba(2,2,2,0.98)');
      eg.addColorStop(0.85, 'rgba(18,22,18,0.75)');
      eg.addColorStop(1, 'rgba(18,22,18,0)');
      ctx.fillStyle = eg;
      ellipse(ctx, cx, cy, 32, 38, cx < 128 ? 0.16 : -0.16);
      ctx.fill();
      ctx.fillStyle = 'rgba(225,235,220,0.9)';
      ellipse(ctx, cx + 2, cy + 2, 3.2, 3.2);
      ctx.fill();
      // blood tear
      const tg = ctx.createLinearGradient(cx, cy + 20, cx, cy + 112);
      tg.addColorStop(0, 'rgba(70,6,6,0.8)');
      tg.addColorStop(1, 'rgba(70,6,6,0)');
      ctx.strokeStyle = tg;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 24);
      ctx.quadraticCurveTo(cx + 4, cy + 66, cx - 2, cy + 108);
      ctx.stroke();
    };
    eye(92, 138);
    eye(164, 138);
    // nose shadow
    ctx.fillStyle = 'rgba(20,26,20,0.65)';
    ellipse(ctx, 122, 190, 8, 15, 0.2);
    ctx.fill();
    ellipse(ctx, 136, 190, 8, 15, -0.2);
    ctx.fill();
    // gaping mouth
    const mg = ctx.createRadialGradient(128, 236, 3, 128, 238, 40);
    mg.addColorStop(0, 'rgba(22,2,2,1)');
    mg.addColorStop(0.6, 'rgba(8,1,1,1)');
    mg.addColorStop(1, 'rgba(8,1,1,0)');
    ctx.fillStyle = mg;
    ellipse(ctx, 128, 238, 28, 42);
    ctx.fill();
    ctx.fillStyle = 'rgba(95,12,12,0.75)';
    ellipse(ctx, 128, 254, 15, 17);
    ctx.fill();
    // teeth hints
    ctx.fillStyle = 'rgba(205,205,180,0.55)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(108 + i * 11, 204);
      ctx.lineTo(113 + i * 11, 218);
      ctx.lineTo(117 + i * 11, 204);
      ctx.closePath();
      ctx.fill();
    }
    // dark veins
    ctx.strokeStyle = 'rgba(42,58,48,0.55)';
    ctx.lineWidth = 2;
    const veins = [
      [70, 84, 98, 108, 86, 120],
      [190, 82, 168, 108, 182, 124],
      [128, 48, 122, 70, 136, 82],
      [64, 196, 80, 214, 76, 240],
      [196, 200, 178, 218, 184, 240],
    ];
    veins.forEach((v) => {
      ctx.beginPath();
      ctx.moveTo(v[0], v[1]);
      ctx.quadraticCurveTo(v[2], v[3], v[4], v[5]);
      ctx.stroke();
    });
    // grime specks
    const rand = rng(666);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(20,30,22,${0.03 + rand() * 0.1})`;
      ellipse(ctx, 46 + rand() * 164, 40 + rand() * 250, 1 + rand() * 3, 1 + rand() * 2);
      ctx.fill();
    }
  });
}

export function createGhostDressTexture() {
  return makeTexture(256, 512, (ctx, w, h) => {
    const rand = rng(1313);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e2dfd0');
    g.addColorStop(0.35, '#c4c0ae');
    g.addColorStop(0.7, '#a29c88');
    g.addColorStop(1, '#5f5a4c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // folds
    for (let i = 0; i < 26; i++) {
      const x = rand() * w;
      const gr = ctx.createLinearGradient(x, 0, x + 16, 0);
      gr.addColorStop(0, 'rgba(40,38,30,0)');
      gr.addColorStop(0.5, `rgba(40,38,30,${0.12 + rand() * 0.2})`);
      gr.addColorStop(1, 'rgba(40,38,30,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x, 0, 16 + rand() * 12, h);
    }
    // grime at hem
    const hg = ctx.createLinearGradient(0, 330, 0, h);
    hg.addColorStop(0, 'rgba(25,22,16,0)');
    hg.addColorStop(0.55, 'rgba(25,22,16,0.4)');
    hg.addColorStop(1, 'rgba(10,8,6,0.9)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 330, w, 182);
    // stains
    for (let i = 0; i < 18; i++) {
      const x = rand() * w;
      const y = 250 + rand() * 250;
      const r = 8 + rand() * 26;
      const gr = ctx.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, 'rgba(55,12,8,0.55)');
      gr.addColorStop(1, 'rgba(55,12,8,0)');
      ctx.fillStyle = gr;
      ellipse(ctx, x, y, r, r * 1.4);
      ctx.fill();
    }
    for (let i = 0; i < 10; i++) {
      const x = rand() * w;
      ctx.strokeStyle = `rgba(40,14,10,${0.2 + rand() * 0.3})`;
      ctx.lineWidth = 2 + rand() * 4;
      ctx.beginPath();
      ctx.moveTo(x, 180 + rand() * 100);
      ctx.lineTo(x + (rand() - 0.5) * 12, 380 + rand() * 100);
      ctx.stroke();
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Partikel, properti kecil                                           */
/* ------------------------------------------------------------------ */

export function createSoftParticleTexture() {
  return makeTexture(
    64,
    64,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { linear: true }
  );
}

export function createKeypadTexture(aniso) {
  return makeTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#161a18';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#4a534d';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    // small display
    ctx.fillStyle = '#0a120e';
    ctx.fillRect(34, 26, w - 68, 52);
    ctx.strokeStyle = '#2c4a3a';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 26, w - 68, 52);
    ctx.fillStyle = 'rgba(110,230,160,0.75)';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('- - - -', w / 2, 54);
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    const kw = 52;
    const kh = 42;
    const gap = 10;
    const startX = (w - (kw * 3 + gap * 2)) / 2;
    const startY = 100;
    keys.forEach((k, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = startX + col * (kw + gap);
      const y = startY + row * (kh + gap);
      ctx.fillStyle = '#2e3531';
      rr(ctx, x, y, kw, kh, 6);
      ctx.fill();
      ctx.strokeStyle = '#59635c';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#d5d9c9';
      ctx.font = 'bold 26px monospace';
      ctx.fillText(k, x + kw / 2, y + kh / 2 + 2);
    });
  }, { aniso });
}

export function createNumberTexture(aniso) {
  return makeTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = 'bold 170px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(225,210,180,0.5)';
    ctx.fillText('13', w / 2, h / 2 + 6);
    ctx.strokeStyle = 'rgba(25,16,10,0.55)';
    ctx.lineWidth = 3;
    ctx.strokeText('13', w / 2, h / 2 + 6);
    // drips
    const rand = rng(13);
    for (let i = 0; i < 7; i++) {
      const x = 40 + rand() * 180;
      const y = 150 + rand() * 20;
      const len = 20 + rand() * 55;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, 'rgba(225,210,180,0.4)');
      g.addColorStop(1, 'rgba(225,210,180,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2 + rand() * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 4, y + len);
      ctx.stroke();
    }
  }, { aniso });
}

export function createTornNoteTexture(aniso) {
  return makeTexture(256, 320, (ctx, w, h) => {
    const rand = rng(47);
    ctx.clearRect(0, 0, w, h);
    // torn paper shape
    ctx.fillStyle = '#c9bd9d';
    ctx.beginPath();
    ctx.moveTo(18, 22);
    ctx.lineTo(232, 14);
    ctx.lineTo(244, 96);
    ctx.lineTo(228, 126);
    ctx.lineTo(242, 160);
    ctx.lineTo(226, 200);
    ctx.lineTo(240, 250);
    ctx.lineTo(220, 304);
    ctx.lineTo(36, 296);
    ctx.lineTo(20, 250);
    ctx.lineTo(32, 214);
    ctx.lineTo(14, 170);
    ctx.lineTo(26, 120);
    ctx.lineTo(12, 78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,44,26,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // lines of handwriting
    ctx.strokeStyle = 'rgba(45,30,20,0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let line = 0; line < 7; line++) {
      let x = 42 + (line === 0 ? 0 : rand() * 12);
      const y = 62 + line * 30;
      while (x < 214) {
        const len = 10 + rand() * 20;
        ctx.beginPath();
        ctx.moveTo(x, y + (rand() - 0.5) * 4);
        ctx.lineTo(x + len, y + (rand() - 0.5) * 5);
        ctx.stroke();
        x += len + 6 + rand() * 5;
      }
    }
    // red scrawl at bottom
    ctx.strokeStyle = 'rgba(125,20,14,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(56, 268);
    ctx.bezierCurveTo(90, 250, 110, 286, 146, 264);
    ctx.bezierCurveTo(168, 250, 190, 280, 214, 262);
    ctx.stroke();
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(50,35,20,${0.03 + rand() * 0.08})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
  }, { aniso });
}
