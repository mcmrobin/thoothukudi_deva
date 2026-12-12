// ─────────────────────────────────────────────────────────────────────────────
//  hud.js — classic DOS status bars (top & bottom), combo meter, blinking door
//  banner, power-up gauges, and the comic-style meme subtitle toast.
//  Everything it shows arrives via the event bus.
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { bus, Events } from '../eventBus.js';
import { drawText, wrapText, measureText, lineHeight } from '../graphics/font.js';

const V = CONFIG.VIEW;
const PLAY_Y = V.HUD_TOP, PLAY_H = V.H - V.HUD_TOP - V.HUD_BOTTOM;

export class HUD {
  constructor(session, atlas) {
    this.session = session; this.atlas = atlas;
    this.caption = null;       // meme subtitle toast
    this.toasts = [];          // small system toasts
    this.achievement = null;
    this.doorOpen = false;
    this.t = 0;

    bus.on(Events.MEME_CAPTION, (p) => { this.caption = { text: p.text, source: p.source, life: 2.4, max: 2.4, key: p.eventKey }; });
    bus.on(Events.TOAST, (p) => { this.toasts.push({ text: p.text, color: p.color || '#ffffff', life: p.time || 1.8 }); if (this.toasts.length > 3) this.toasts.shift(); });
    bus.on(Events.ACHIEVEMENT, (p) => { this.achievement = { title: p.title, desc: p.desc, life: 3.2 }; });
    bus.on(Events.DOOR_OPEN, () => { this.doorOpen = true; });
    bus.on(Events.LEVEL_START, () => { this.doorOpen = false; this.caption = null; });
  }

  update(dt) {
    this.t += dt;
    if (this.caption && (this.caption.life -= dt) <= 0) this.caption = null;
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    if (this.achievement && (this.achievement.life -= dt) <= 0) this.achievement = null;
  }

  render(ctx, world, levelNumber) {
    this.renderTop(ctx, levelNumber, world);
    this.renderBottom(ctx, world);
    if (world) this.renderBoss(ctx, world);
    this.renderOverlays(ctx);
  }

  /** Boss name + health bar along the top of the playfield, and a big intro title. */
  renderBoss(ctx, world) {
    const b = world.boss;
    if (!b || !world.bossFight || world.bossMsg) return;
    const y = PLAY_Y + 3, w = 120, x = Math.round(V.W / 2 - w / 2);
    drawText(ctx, b.def.name, V.W / 2, y, '#ff8fb0', { align: 'center', shadow: '#000' });
    ctx.fillStyle = '#000000'; ctx.fillRect(x - 1, y + 9, w + 2, 6);
    ctx.fillStyle = '#5a0000'; ctx.fillRect(x, y + 10, w, 4);
    ctx.fillStyle = b.def.vulnerable(b) ? '#ff5555' : '#8888aa';
    ctx.fillRect(x, y + 10, Math.round(w * b.hp / b.maxHp), 4);
    for (let i = 1; i < b.maxHp; i++) { ctx.fillStyle = '#000000'; ctx.fillRect(x + Math.round(w * i / b.maxHp), y + 10, 1, 4); }
    if (world.bossIntro > 0 && Math.floor(world.bossIntro * 4) % 2 === 0) drawText(ctx, 'BOSS FIGHT!', V.W / 2, PLAY_Y + 60, '#ffff55', { align: 'center', scale: 2, shadow: '#000' });
  }

  renderTop(ctx, levelNumber, world = null) {
    const s = this.session;
    ctx.fillStyle = '#000080'; ctx.fillRect(0, 0, V.W, V.HUD_TOP);
    ctx.fillStyle = '#5555ff'; ctx.fillRect(0, V.HUD_TOP - 1, V.W, 1);
    drawText(ctx, 'SCORE:', 4, 3, '#55ffff');
    drawText(ctx, String(s.score).padStart(7, '0'), 42, 3, '#ffffff');
    drawText(ctx, 'LEVEL:', 108, 3, '#55ffff');
    drawText(ctx, String(levelNumber), 146, 3, '#ffffff');
    if (world && world.players.length > 1 && !world.players[1].gone) {
      // 2P: each friend's spare lives, in his shirt colour (D = Deva, S = Samuel)
      [['D', '#f8f8f8', 0, 164], ['S', '#ff8a1e', 1, 212]].forEach(([tag, col, i, x]) => {
        drawText(ctx, tag, x, 3, col);
        const n = s.livesOf(i);
        if (world.players[i].out) { drawText(ctx, 'OUT', x + 8, 3, '#ff5555'); return; }
        for (let k = 0; k < Math.min(n, 4); k++) drawText(ctx, '♥', x + 8 + k * 7, 3, '#ff5555');
        if (n > 4) drawText(ctx, `+${n - 4}`, x + 8 + 4 * 7, 3, '#ff5555');
      });
    } else {
      drawText(ctx, 'LIVES:', 166, 3, '#55ffff');
      const shown = Math.min(s.lives, 6);
      for (let i = 0; i < shown; i++) drawText(ctx, '♥', 204 + i * 7, 3, '#ff5555');
      if (s.lives > 6) drawText(ctx, `+${s.lives - 6}`, 204 + 6 * 7, 3, '#ff5555');
    }
    drawText(ctx, 'HI', 262, 3, '#55ffff');
    drawText(ctx, String(s.highScore).padStart(7, '0').slice(-7), 276, 3, '#ffff55');
  }

  renderBottom(ctx, world) {
    const y0 = V.H - V.HUD_BOTTOM;
    ctx.fillStyle = '#000080'; ctx.fillRect(0, y0, V.W, V.HUD_BOTTOM);
    ctx.fillStyle = '#5555ff'; ctx.fillRect(0, y0, V.W, 1);
    if (!world) return;
    const p = world.player;
    let x = 4;
    const y = y0 + 4;
    if (world.bossFight) { // hearts instead of the jetpack gauge
      drawText(ctx, 'HEALTH', x, y, '#ffffff'); x += 40;
      for (let i = 0; i < p.maxHp; i++) drawText(ctx, '♥', x + i * 7, y, i < p.hp ? '#ff5555' : '#4a2a4a');
      x += p.maxHp * 7 + 8;
    } else {
    // jetpack fuel gauge
    drawText(ctx, 'JETPACK', x, y, p.fuel > 0 ? '#ffffff' : '#5555aa');
    x += 44;
    ctx.fillStyle = '#000000'; ctx.fillRect(x, y, 42, 7);
    const f = p.fuel / CONFIG.POWERUPS.jetpackFuelMax;
    ctx.fillStyle = p.jetOn ? (Math.floor(this.t * 8) % 2 ? '#ff5555' : '#ffff55') : '#55ff55';
    ctx.fillRect(x + 1, y + 1, Math.round(40 * f), 5);
    x += 48;
    }
    if (p.hasGun) { drawText(ctx, 'GOLI', x, y, '#8fe0b0'); x += 28; }
    if (p.singam > 0) { drawText(ctx, `SINGAM ${Math.ceil(p.singam)}`, x, y, p.singam < 4 && Math.floor(this.t * 6) % 2 ? '#ff5555' : '#ffd23b'); x += 60; }
    if (p.chill > 0) { drawText(ctx, `CHILL ${Math.ceil(p.chill)}`, x, y, '#6fe878'); x += 50; }

    // combo meter (right)
    const s = this.session;
    if (s.combo >= 2) {
      const cx = V.W - 70;
      drawText(ctx, `COMBO X${s.multiplier}`, cx, y, '#ff8fb0');
      ctx.fillStyle = '#330022'; ctx.fillRect(cx, y + 8, 64, 2);
      ctx.fillStyle = '#ff8fb0'; ctx.fillRect(cx, y + 8, Math.round(64 * s.comboT / CONFIG.SCORING.comboWindow), 2);
    }

    // banner line
    const by = y0 + 15;
    if (world.bossFight && world.boss) {
      drawText(ctx, world.boss.def.objective(world.boss), V.W / 2, by, '#ffd23b', { align: 'center' });
    } else if (world.doorOpen) {
      if (Math.floor(this.t * 3) % 2 === 0) drawText(ctx, 'DOOR OPEN ஆயிடுச்சு! போ!', V.W / 2, by, '#ffff55', { align: 'center' });
    } else if (world.trophyCollected && world.boss) {
      drawText(ctx, 'TROPHY கிடைச்சுது! NOW BEAT THE BOSS AT THE GATE!', V.W / 2, by, '#ffd23b', { align: 'center' });
    } else {
      const goal = `GOAL: ${world.meta.goal || 'GET THE TROPHY!'}`.toUpperCase();
      const maxW = V.W - 8;
      const w = measureText(goal);
      ctx.save(); ctx.beginPath(); ctx.rect(4, by - 2, maxW, 14); ctx.clip();
      const off = w > maxW ? -((this.t * 28) % (w + 40)) + 40 : 0;
      drawText(ctx, goal, 4 + off, by, '#aaaaaa');
      ctx.restore();
    }
  }

  renderOverlays(ctx) {
    // meme subtitle toast (comic popup)
    if (this.caption) {
      const c = this.caption;
      const lines = wrapText(c.text, 220).slice(0, 3);
      const lh = lines.map((l) => lineHeight(l));
      const age = c.max - c.life;
      const pop = Math.min(1, age / 0.12);
      const w = Math.max(...lines.map((l) => measureText(l))) + 14, h = lh.reduce((a, b) => a + b, 0) + 4;
      const x = Math.round(V.W / 2 - (w * pop) / 2), y = PLAY_Y + 6;
      ctx.globalAlpha = Math.min(1, c.life * 3);
      ctx.fillStyle = '#000000'; ctx.fillRect(x + 2, y + 2, Math.round(w * pop), Math.round(h * pop));
      ctx.fillStyle = '#ffef5a'; ctx.fillRect(x, y, Math.round(w * pop), Math.round(h * pop));
      ctx.strokeStyle = '#141414'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, Math.round(w * pop) - 1, Math.round(h * pop) - 1);
      if (pop >= 1) {
        // speech-bubble tail
        ctx.fillStyle = '#ffef5a'; ctx.fillRect(x + 10, y + h, 6, 2); ctx.fillRect(x + 10, y + h + 2, 3, 2);
        let ly = y + 4;
        lines.forEach((l, i) => { drawText(ctx, l, V.W / 2, ly + (lh[i] > 9 ? 3 : 1), '#141414', { align: 'center' }); ly += lh[i]; });
      }
      ctx.globalAlpha = 1;
    }

    // achievement banner
    if (this.achievement) {
      const a = this.achievement, y = PLAY_Y + PLAY_H - 44;
      const w = Math.max(measureText('ACHIEVEMENT UNLOCKED!'), measureText(a.title)) + 20;
      ctx.globalAlpha = Math.min(1, a.life * 3);
      ctx.fillStyle = '#3a2a00'; ctx.fillRect(V.W / 2 - w / 2, y, w, 27);
      ctx.strokeStyle = '#ffd23b'; ctx.strokeRect(V.W / 2 - w / 2 + 0.5, y + 0.5, w - 1, 26);
      drawText(ctx, '★ ACHIEVEMENT UNLOCKED!', V.W / 2, y + 3, '#ffd23b', { align: 'center' });
      drawText(ctx, a.title, V.W / 2, y + 14, '#ffffff', { align: 'center' });
      ctx.globalAlpha = 1;
    }

    // small toasts
    this.toasts.forEach((t, i) => {
      ctx.globalAlpha = Math.min(1, t.life * 3);
      drawText(ctx, t.text, V.W / 2, PLAY_Y + PLAY_H - 16 - i * 13, t.color, { align: 'center', shadow: '#000' });
    });
    ctx.globalAlpha = 1;

  }
}
