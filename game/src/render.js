// Emberfall Vale — renderer. One canvas, one art direction: warm painterly
// greens by day, ember orange at dusk, deep blue dark at night, and a HUD
// drawn in the same wood-and-parchment style as the world.
import { VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { lightLevel } from './world.js';
import { ITEM_NAMES } from './player.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function skyColors(light, t) {
  if (t < 0.08) return ['#f7b267', '#e07a5f'];
  if (t < 0.45) return ['#8fd0e8', '#cfeeda'];
  if (t < 0.58) return ['#e8833a', '#7a4a6e'];
  return ['#0d1b33', '#1c2f55'];
}

function groundColor(light) {
  const day = [86, 138, 74];
  const night = [28, 44, 38];
  return day.map((c, i) => Math.round(c * light + night[i] * (1 - light)));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.scale(dpr, dpr);
  let camX = 0;
  let camY = 0;

  function cameraFor(player) {
    camX = Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2));
    camY = Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2));
  }

  function drawGround(world, light) {
    const [r, g, b] = groundColor(light);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Grass tufts and stones, placed by a hash of tile coords — stable forever.
    const x0 = Math.floor(camX / 64) * 64;
    const y0 = Math.floor(camY / 64) * 64;
    for (let tx = x0; tx < camX + VIEW_W + 64; tx += 64) {
      for (let ty = y0; ty < camY + VIEW_H + 64; ty += 64) {
        const h = hash(tx, ty);
        if (h < 0.45) {
          ctx.strokeStyle = `rgba(0,0,0,${0.10 + h * 0.12})`;
          ctx.lineWidth = 1.5;
          const sx = tx - camX + 12 + h * 40;
          const sy = ty - camY + 14 + hash(ty, tx) * 36;
          ctx.beginPath();
          ctx.moveTo(sx, sy); ctx.lineTo(sx - 3, sy - 8);
          ctx.moveTo(sx + 4, sy); ctx.lineTo(sx + 6, sy - 9);
          ctx.moveTo(sx + 8, sy); ctx.lineTo(sx + 10, sy - 7);
          ctx.stroke();
        } else if (h > 0.9) {
          ctx.fillStyle = 'rgba(255,255,220,0.10)';
          ctx.beginPath();
          ctx.arc(tx - camX + h * 50, ty - camY + 20, 5 + h * 8, 0, 6.29);
          ctx.fill();
        }
      }
    }
    // A worn dirt clearing at the vale's heart, where the vale began.
    ctx.fillStyle = `rgba(150,110,70,${0.35 * light + 0.1})`;
    ctx.beginPath();
    ctx.ellipse(WORLD_W / 2 - camX, WORLD_H / 2 - camY, 150, 100, 0.3, 0, 6.29);
    ctx.fill();
  }

  function drawTree(t, light) {
    const x = t.x - camX;
    const y = t.y - camY;
    if (x < -80 || x > VIEW_W + 80 || y < -120 || y > VIEW_H + 80) return;
    const s = t.size;
    const sway = Math.sin(t.sway + performance.now() / 1400) * 2;
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x - 5 * s, y - 8, 10 * s, 26);
    if (t.kind === 'pine') {
      ctx.fillStyle = `rgb(${20 + light * 30},${70 + light * 70},${30 + light * 30})`;
      for (let i = 0; i < 3; i++) {
        const w = (44 - i * 11) * s;
        const yy = y - 6 - i * 26 * s;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 + sway, yy);
        ctx.lineTo(x + sway, yy - 34 * s);
        ctx.lineTo(x + w / 2 + sway, yy);
        ctx.closePath(); ctx.fill();
      }
    } else if (t.kind === 'oak') {
      ctx.fillStyle = `rgb(${40 + light * 40},${100 + light * 60},${30 + light * 25})`;
      for (const [ox, oy, rr] of [[-16, -30, 20], [14, -34, 22], [0, -52, 24]]) {
        ctx.beginPath(); ctx.arc(x + ox * s + sway, y + oy * s, rr * s, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = '#c96a2e';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(x + (hash(t.x, i) - 0.5) * 44 * s, y - 30 - hash(i, t.y) * 30 * s, 3, 0, 6.29); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#e8e2d0';
      ctx.fillRect(x - 4 * s, y - 46 * s, 8 * s, 46 * s);
      ctx.fillStyle = `rgb(${120 + light * 60},${160 + light * 60},${60 + light * 40})`;
      ctx.beginPath(); ctx.arc(x + sway, y - 56 * s, 22 * s, 0, 6.29); ctx.fill();
    }
    if (t.hp < 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('✕'.repeat(3 - t.hp), x - 12, y - 70 * s);
    }
  }

  function drawRock(r, light) {
    const x = r.x - camX;
    const y = r.y - camY;
    ctx.fillStyle = `rgb(${110 + light * 50},${110 + light * 50},${115 + light * 45})`;
    ctx.beginPath();
    ctx.moveTo(x - 22 * r.size, y + 8); ctx.lineTo(x - 14 * r.size, y - 16 * r.size);
    ctx.lineTo(x + 8 * r.size, y - 20 * r.size); ctx.lineTo(x + 22 * r.size, y + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(x - 14 * r.size, y - 16 * r.size); ctx.lineTo(x + 8 * r.size, y - 20 * r.size); ctx.lineTo(x + 2 * r.size, y - 6 * r.size); ctx.closePath(); ctx.fill();
    if (r.hp < 3) { ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('✕'.repeat(3 - r.hp), x - 12, y - 26); }
  }

  function drawBush(b, light) {
    const x = b.x - camX;
    const y = b.y - camY;
    ctx.fillStyle = `rgb(${30 + light * 40},${90 + light * 60},${35 + light * 30})`;
    for (const [ox, oy, rr] of [[-12, 0, 13], [10, -2, 14], [0, -10, 14]]) {
      ctx.beginPath(); ctx.arc(x + ox, y + oy, rr, 0, 6.29); ctx.fill();
    }
    if (b.berries > 0) {
      ctx.fillStyle = '#e63946';
      for (let i = 0; i < b.berries; i++) {
        ctx.beginPath(); ctx.arc(x - 12 + i * 11, y - 8 - (i % 2) * 6, 4, 0, 6.29); ctx.fill();
      }
    }
  }

  function drawHerb(h, light) {
    if (h.taken) return;
    const x = h.x - camX;
    const y = h.y - camY;
    ctx.strokeStyle = `rgb(${80 + light * 80},${180 + light * 60},${120})`;
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 6, y); ctx.lineTo(x + i * 8, y - 14); ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x, y - 18, 4, 0, 6.29); ctx.fill();
  }

  function drawMushroom(m, light) {
    if (m.taken) return;
    const x = m.x - camX;
    const y = m.y - camY;
    ctx.fillStyle = '#f4f1de';
    ctx.fillRect(x - 2, y - 8, 4, 10);
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.arc(x, y - 8, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 4, y - 12, 2, 0, 6.29); ctx.arc(x + 4, y - 13, 2, 0, 6.29); ctx.fill();
  }

  function drawFire(f, light, now) {
    const x = f.x - camX;
    const y = f.y - camY;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 150);
    glow.addColorStop(0, 'rgba(255,170,60,0.55)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 150, y - 150, 300, 300);
    ctx.fillStyle = '#4a3220';
    ctx.beginPath(); ctx.ellipse(x, y + 8, 26, 9, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 18, y + 6); ctx.lineTo(x + 18, y + 10); ctx.moveTo(x + 18, y + 6); ctx.lineTo(x - 18, y + 10); ctx.stroke();
    const fl = 16 + Math.sin(now / 90) * 4 + Math.sin(now / 47) * 3;
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.moveTo(x - 10, y + 6); ctx.quadraticCurveTo(x - 12, y - fl, x, y - fl - 8); ctx.quadraticCurveTo(x + 12, y - fl, x + 10, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.moveTo(x - 5, y + 6); ctx.quadraticCurveTo(x - 6, y - fl * 0.6, x, y - fl * 0.6 - 4); ctx.quadraticCurveTo(x + 6, y - fl * 0.6, x + 5, y + 6); ctx.closePath(); ctx.fill();
  }

  function drawShelter(s) {
    const x = s.x - camX;
    const y = s.y - camY;
    ctx.fillStyle = '#7a5230';
    ctx.beginPath(); ctx.moveTo(x - 44, y + 14); ctx.lineTo(x - 30, y - 30); ctx.lineTo(x + 40, y - 30); ctx.lineTo(x + 44, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath(); ctx.moveTo(x - 30, y - 30); ctx.lineTo(x + 40, y - 30); ctx.lineTo(x + 36, y + 14); ctx.lineTo(x - 26, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath(); ctx.moveTo(x - 26, y + 14); ctx.lineTo(x - 16, y - 22); ctx.lineTo(x + 30, y - 22); ctx.lineTo(x + 36, y + 14); ctx.closePath(); ctx.fill();
  }

  function drawSnare(s) {
    const x = s.x - camX;
    const y = s.y - camY;
    ctx.strokeStyle = '#c9b18a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x - 22, y - 10); ctx.stroke();
    if (s.caught) {
      ctx.fillStyle = '#d9d9d9';
      ctx.beginPath(); ctx.ellipse(x, y, 10, 7, 0.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('🐇 caught!', x - 28, y - 18);
    }
  }

  function drawWolf(w, light) {
    const x = w.x - camX;
    const y = w.y - camY;
    const dir = w.x > (w.tx || w.x) ? 1 : -1;
    void dir;
    const bob = Math.sin(performance.now() / 160 + w.x) * 2;
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath(); ctx.ellipse(x, y + bob, 26, 13, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 24, y - 8 + bob, 11, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 18, y - 16 + bob); ctx.lineTo(x + 22, y - 26 + bob); ctx.lineTo(x + 26, y - 15 + bob); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 28, y - 16 + bob); ctx.lineTo(x + 32, y - 26 + bob); ctx.lineTo(x + 34, y - 14 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c303a';
    ctx.beginPath(); ctx.moveTo(x - 24, y + bob); ctx.lineTo(x - 38, y - 6 + bob); ctx.lineTo(x - 36, y + 6 + bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a3f4a';
    ctx.lineWidth = 4;
    for (const lx of [-14, 14]) {
      ctx.beginPath(); ctx.moveTo(x + lx, y + 8 + bob); ctx.lineTo(x + lx, y + 20); ctx.stroke();
    }
    // Eyes glow — the threat reads at a glance, even in the dark.
    ctx.fillStyle = w.state === 'bite' ? '#ff3b30' : '#ffd166';
    ctx.beginPath(); ctx.arc(x + 27, y - 10 + bob, 2.6, 0, 6.29); ctx.arc(x + 31, y - 9 + bob, 2.6, 0, 6.29); ctx.fill();
    if (w.hp < 3) {
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(x - 16, y - 34 + bob, 32 * (w.hp / 3), 4);
    }
  }

  function drawPlayer(player, light, now) {
    const x = player.x - camX;
    const y = player.y - camY;
    if (player.torch) {
      const glow = ctx.createRadialGradient(x, y, 6, x, y, 130);
      glow.addColorStop(0, 'rgba(255,190,80,0.4)');
      glow.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 130, y - 130, 260, 260);
    }
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + 16, 16, 6, 0, 0, 6.29); ctx.fill();
    const bob = player.moving ? Math.sin(player.walkPhase) * 3 : Math.sin(now / 600) * 1;
    const swing = player.attackAnim > 0 ? Math.sin((0.28 - player.attackAnim) / 0.28 * Math.PI) * -50 : 0;
    // Cloak body.
    ctx.fillStyle = '#3d6b35';
    ctx.beginPath(); ctx.moveTo(x - 13, y + 14); ctx.quadraticCurveTo(x - 15, y - 8, x, y - 12 + bob); ctx.quadraticCurveTo(x + 15, y - 8, x + 13, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c4f28';
    ctx.fillRect(x - 13, y + 10, 26, 4);
    // Hooded head.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath(); ctx.arc(x, y - 16 + bob, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3d6b35';
    ctx.beginPath(); ctx.arc(x, y - 18 + bob, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 11, y - 18 + bob); ctx.lineTo(x - 4, y - 30 + bob); ctx.lineTo(x + 2, y - 18 + bob); ctx.closePath(); ctx.fill();
    // Hatchet arm, swings when attacking.
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 6 * player.facing, y - 4 + bob); ctx.lineTo(x + 16 * player.facing, y + 2 + bob + swing * 0.4); ctx.stroke();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    const hx = x + (16 + swing * 0.3) * player.facing;
    const hy = y + 2 + bob + swing * 0.4;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 10 * player.facing, hy - 12); ctx.stroke();
    ctx.fillStyle = '#c0c8d0';
    ctx.beginPath(); ctx.moveTo(hx + 10 * player.facing, hy - 12); ctx.lineTo(hx + 18 * player.facing, hy - 4); ctx.lineTo(hx + 10 * player.facing, hy - 2); ctx.closePath(); ctx.fill();
    if (player.torch) {
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 14 * player.facing, y + bob); ctx.lineTo(x - 20 * player.facing, y - 14 + bob); ctx.stroke();
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.arc(x - 20 * player.facing, y - 18 + bob, 5 + Math.sin(now / 80) * 1.5, 0, 6.29); ctx.fill();
    }
    if (player.hurtFlash > 0) {
      ctx.fillStyle = `rgba(255,40,40,${player.hurtFlash * 0.5})`;
      ctx.beginPath(); ctx.arc(x, y, 24, 0, 6.29); ctx.fill();
    }
    // Gather progress ring.
    if (player.gatherTimer > 0 && player.gatherTarget) {
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y - 34, 12, -Math.PI / 2, -Math.PI / 2 + (player.gatherTimer / 0.55) * Math.PI * 2); ctx.stroke();
    }
  }

  function drawParticles(world, light) {
    if (!world.isNight) {
      // Daytime embers drift up from the vale floor.
      ctx.fillStyle = 'rgba(255,180,90,0.5)';
      for (const e of world.embers) {
        const x = e.x - camX;
        const y = e.y - camY;
        if (x < 0 || x > VIEW_W || y < 0 || y > VIEW_H) continue;
        ctx.globalAlpha = 0.25 + 0.25 * Math.sin(performance.now() / 300 + e.ph);
        ctx.beginPath(); ctx.arc(x, y, e.s * 2, 0, 6.29); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = '#cfe86b';
      for (const f of world.fireflies) {
        const x = f.x + Math.sin(performance.now() / 900 + f.ph) * 14 - camX;
        const y = f.y + Math.cos(performance.now() / 700 + f.ph) * 10 - camY;
        if (x < 0 || x > VIEW_W || y < 0 || y > VIEW_H) continue;
        ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(performance.now() / 500 + f.ph));
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 6.29); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (world.weather === 'rain') {
      ctx.strokeStyle = 'rgba(180,200,255,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const d of world.rainDrops) {
        const x = d.x - camX;
        const y = d.y - camY;
        ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14);
      }
      ctx.stroke();
    }
  }

  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = VIEW_W;
  nightCanvas.height = VIEW_H;
  const nightCtx = nightCanvas.getContext('2d');

  function drawNightOverlay(world, player, light) {
    const darkness = Math.max(0, 0.82 - light);
    if (darkness <= 0.02) return;
    // Paint the darkness on an offscreen canvas and cut light holes out of
    // THAT layer, so the player and the campfire underneath stay visible.
    nightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
    nightCtx.fillStyle = `rgba(6,12,30,${darkness * 0.72})`;
    nightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
    nightCtx.globalCompositeOperation = 'destination-out';
    const holes = [{ x: player.x - camX, y: player.y - camY, r: player.torch ? 210 : 130 }];
    for (const f of world.fires) holes.push({ x: f.x - camX, y: f.y - camY, r: 190 });
    for (const h of holes) {
      const g = nightCtx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      nightCtx.fillStyle = g;
      nightCtx.beginPath(); nightCtx.arc(h.x, h.y, h.r, 0, 6.29); nightCtx.fill();
    }
    nightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(nightCanvas, 0, 0);
  }

  function bar(x, y, w, h, frac, fill, label, icon) {
    ctx.fillStyle = 'rgba(20,14,8,0.75)';
    roundRect(x - 2, y - 2, w + 4, h + 4, 6); ctx.fill();
    ctx.fillStyle = '#241a10';
    roundRect(x, y, w, h, 5); ctx.fill();
    ctx.fillStyle = fill;
    if (frac > 0) { roundRect(x, y, Math.max(6, w * frac), h, 5); ctx.fill(); }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${icon} ${label} ${Math.ceil(frac * 100)}`, x + 8, y + h - 4);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHUD(world, player, screen, craftOpen, best) {
    const light = lightLevel(world);
    // Top-left: health, hunger, stamina — parchment panel.
    ctx.fillStyle = 'rgba(30,20,10,0.55)';
    roundRect(12, 10, 300, 96, 10); ctx.fill();
    bar(24, 20, 260, 20, player.health / 100, '#e63946', 'HEALTH', '♥');
    bar(24, 46, 260, 20, player.hunger / 100, '#f4a261', 'HUNGER', '🍖');
    bar(24, 72, 260, 16, player.stamina / 100, '#8ecae6', 'STAMINA', '⚡');
    // Top-center: day dial + clock.
    const cx = VIEW_W / 2;
    ctx.fillStyle = 'rgba(30,20,10,0.55)';
    roundRect(cx - 150, 10, 300, 52, 10); ctx.fill();
    ctx.fillStyle = '#ffe8b3';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    const phase = world.isNight ? '🌙 NIGHT' : (world.time < 0.45 ? '☀️ DAY' : '🌇 DUSK');
    ctx.fillText(`DAY ${world.day}  •  ${phase}`, cx, 32);
    ctx.fillStyle = '#2b2118';
    roundRect(cx - 130, 40, 260, 8, 4); ctx.fill();
    ctx.fillStyle = world.isNight ? '#7d8fc9' : '#ffd166';
    roundRect(cx - 130, 40, 260 * world.time, 8, 4); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - 130 + 260 * world.time, 44, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = world.isNight ? '#ffd166' : '#fff';
    ctx.beginPath(); ctx.arc(cx - 130 + 260 * world.time, 44, 3, 0, 6.29); ctx.fill();
    // Top-right: objective + wolves + best.
    ctx.fillStyle = 'rgba(30,20,10,0.55)';
    roundRect(VIEW_W - 312, 10, 300, 118, 10); ctx.fill();
    ctx.fillStyle = '#ffe8b3';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    const objective = world.isNight
      ? '⚠ Night: stay by fire — wolves hunt'
      : (player.campfires === 0 ? '⛏ Gather 5 wood + 3 stone, then build a Campfire (C)' : '🔥 Fire built! Gather, craft, survive the night');
    const words = objective.split(' ');
    const lines = [''];
    for (const w of words) {
      if ((lines[lines.length - 1] + ' ' + w).trim().length > 34) lines.push(w);
      else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim();
    }
    lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, VIEW_W - 300, 30 + i * 20));
    ctx.fillStyle = '#fff';
    ctx.font = '14px sans-serif';
    ctx.fillText(`🐺 Wolves slain: ${player.kills}    🌲 Gathered: ${player.gathered}`, VIEW_W - 300, 78);
    ctx.fillText(`🏕 Fires: ${player.campfires}   🛖 Shelters: ${player.shelters}   Best: ${best > 0 ? best + ' days' : '—'}`, VIEW_W - 300, 100);
    if (world.weather === 'rain') {
      ctx.fillStyle = '#8ecae6';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('🌧 RAIN — cold drains hunger faster', VIEW_W - 300, 120);
    }
    // Bottom: inventory hotbar in the same wood style.
    const items = ['wood', 'stone', 'berry', 'fiber', 'herb', 'mushroom', 'meat'];
    const slot = 62;
    const totalW = items.length * slot + 8;
    const bx = (VIEW_W - totalW) / 2;
    const by = VIEW_H - 74;
    ctx.fillStyle = 'rgba(30,20,10,0.6)';
    roundRect(bx - 6, by - 26, totalW + 12, 96, 10); ctx.fill();
    ctx.fillStyle = '#ffe8b3';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('INVENTORY — E eats berries/meat • C crafts • click gathers • Space dodges', VIEW_W / 2, by - 10);
    const icons = { wood: '🪵', stone: '🪨', berry: '🫐', fiber: '🌿', herb: '🌼', mushroom: '🍄', meat: '🍖' };
    items.forEach((item, i) => {
      const sx = bx + i * slot;
      ctx.fillStyle = 'rgba(60,40,20,0.85)';
      roundRect(sx, by, 54, 54, 8); ctx.fill();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 2;
      roundRect(sx, by, 54, 54, 8); ctx.stroke();
      ctx.font = '24px sans-serif';
      ctx.fillText(icons[item], sx + 27, by + 32);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(String(player.inv[item] || 0), sx + 27, by + 50);
      ctx.fillStyle = '#ffe8b3';
      ctx.font = '10px sans-serif';
      ctx.fillText(ITEM_NAMES[item].toUpperCase(), sx + 27, by + 66);
    });
    // Warmth / shelter badges.
    let badgeY = 116;
    if (player.warm) { drawBadge('🔥 WARM — healing', badgeY); badgeY += 26; }
    if (player.sheltered) { drawBadge('🛖 SHELTERED from the rain', badgeY); badgeY += 26; }
    if (player.torch) { drawBadge('🕯 TORCH lit — wolves keep back', badgeY); badgeY += 26; }
    if (player.spear) { drawBadge('🗡 SPEAR — double damage', badgeY); badgeY += 26; }
    void screen;
    void craftOpen;
    void light;
  }

  function drawBadge(text, y) {
    ctx.font = 'bold 13px sans-serif';
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = 'rgba(30,20,10,0.6)';
    roundRect(12, y, w, 22, 8); ctx.fill();
    ctx.fillStyle = '#ffe8b3';
    ctx.textAlign = 'left';
    ctx.fillText(text, 21, y + 15);
  }

  function drawCraftPanel(player) {
    ctx.fillStyle = 'rgba(10,8,6,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const pw = 640;
    const ph = 480;
    const px = (VIEW_W - pw) / 2;
    const py = (VIEW_H - ph) / 2;
    ctx.fillStyle = '#f3e5c3';
    roundRect(px, py, pw, ph, 14); ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    roundRect(px, py, pw, ph, 14); ctx.stroke();
    ctx.fillStyle = '#4a3220';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚒ CRAFTING — spend one resource to save another', VIEW_W / 2, py + 36);
    ctx.font = '14px sans-serif';
    ctx.fillText('Press 1–6 or click a recipe. C closes.', VIEW_W / 2, py + 58);
    return { px, py, pw, ph };
  }

  function drawTitle(world, best) {
    ctx.fillStyle = 'rgba(8,10,20,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9f1c';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERFALL VALE', VIEW_W / 2, 170);
    ctx.fillStyle = '#ffe8b3';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('A survival game — gather by day, fear the night', VIEW_W / 2, 210);
    ctx.fillStyle = '#fff';
    ctx.font = '17px sans-serif';
    const lines = [
      '🌲 Chop wood • 🪨 Mine stone • 🫐 Pick berries • 🌿 Gather fiber',
      '🔥 Craft a Campfire before dusk — wolves hunt after dark',
      '🗡 A Spear turns the hunt around • 🪤 A Snare feeds you at dawn',
      'WASD / arrows walk • Click gathers & swings • E eats • C crafts • Space dodges',
      'Survive as many days as you can. Hunger drains; starving hurts.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 268 + i * 32));
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('— Press ENTER or click to begin —', VIEW_W / 2, 470);
    if (best > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = '16px sans-serif';
      ctx.fillText(`Best run: ${best} day${best === 1 ? '' : 's'}`, VIEW_W / 2, 505);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '13px sans-serif';
    ctx.fillText('Original game • art, names and sounds made for Emberfall Vale', VIEW_W / 2, 690);
    void world;
  }

  function drawGameOver(world, player, best) {
    ctx.fillStyle = 'rgba(10,4,4,0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e63946';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('THE VALE CLAIMS YOU', VIEW_W / 2, 220);
    ctx.fillStyle = '#ffe8b3';
    ctx.font = '20px sans-serif';
    ctx.fillText(`You survived ${player.days} day${player.days === 1 ? '' : 's'} — ${player.gathered} gathered, ${player.kills} wolves slain, ${player.campfires} fires built`, VIEW_W / 2, 275);
    ctx.fillStyle = '#fff';
    ctx.font = '17px sans-serif';
    ctx.fillText(`Best run: ${best} day${best === 1 ? '' : 's'}`, VIEW_W / 2, 315);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press ENTER to try again', VIEW_W / 2, 380);
    void world;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8,10,20,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, 330);
    ctx.font = '17px sans-serif';
    ctx.fillText('P resumes • M mutes sound', VIEW_W / 2, 370);
  }

  function draw(world, player, screen, opts) {
    const now = performance.now();
    const light = lightLevel(world);
    cameraFor(player);
    const [r1, g1, b1] = skyColors(light, world.time).map((c) => c);
    void r1; void g1; void b1;
    drawGround(world, light);
    for (const s of world.shelters) drawShelter(s);
    for (const f of world.fires) drawFire(f, light, now);
    for (const s of world.snares) drawSnare(s);
    for (const b of world.bushes) drawBush(b, light);
    for (const h of world.herbs) drawHerb(h, light);
    for (const m of world.mushrooms) drawMushroom(m, light);
    for (const r of world.rocks) drawRock(r, light);
    for (const t of world.trees) drawTree(t, light);
    for (const w of world.wolves) drawWolf(w, light);
    drawPlayer(player, light, now);
    drawParticles(world, light);
    drawNightOverlay(world, player, light);
    // Vignette for mood.
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawHUD(world, player, screen, opts.craftOpen, opts.best);
    if (opts.craftOpen) drawCraftPanel(player);
    if (opts.messages) drawMessages(opts.messages);
    if (screen === SCREEN_TITLE) drawTitle(world, opts.best);
    if (screen === SCREEN_OVER) drawGameOver(world, player, opts.best);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  function drawMessages(messages) {
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px sans-serif';
    messages.slice(-4).forEach((m, i) => {
      ctx.fillStyle = 'rgba(20,14,8,0.65)';
      const w = ctx.measureText(m).width + 16;
      roundRect(12, VIEW_H - 150 - (3 - i) * 26, w, 22, 6); ctx.fill();
      ctx.fillStyle = '#ffe8b3';
      ctx.fillText(m, 20, VIEW_H - 134 - (3 - i) * 26);
    });
  }

  return { draw, drawCraftPanel, cameraFor };
}
