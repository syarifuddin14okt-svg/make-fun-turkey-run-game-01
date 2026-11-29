// TURKEY RUN — all drawing: autumn farm, turkey, farmer, hazards, HUD, screens.
// One clear job: turn a World state into a frame on a 1280x720 canvas. No
// simulation here, no sound here — only what the player sees. All art is
// drawn in code; there are no image files and no network requests.

import {
  GOAL_DISTANCE_M, GROUND_Y, PALETTE, TURKEY_RADIUS, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The turkey: tail fan, round body, head, beak, wattle, running legs. */
function drawTurkey(ctx, x, y, t, flap, invulnerable, running) {
  if (invulnerable > 0 && Math.floor(t * 14) % 2 === 0) return; // blink
  const bob = running ? Math.sin(t * 14) * 2 : Math.sin(t * 2) * 2;
  const wingFlap = flap > 0 ? -0.9 + Math.sin(t * 40) * 0.25 : -0.25 + Math.sin(t * 6) * 0.08;
  ctx.save();
  ctx.translate(x, y + bob);

  // Tail fan (behind the body).
  for (let i = -2; i <= 2; i += 1) {
    const a = -Math.PI / 2 + i * 0.34;
    const len = 52 - Math.abs(i) * 7;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.tailOuter : PALETTE.tailMid;
    ctx.beginPath();
    ctx.ellipse(0, -len / 2 - 8, 11, len / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.tailInner;
    ctx.beginPath();
    ctx.ellipse(0, -len / 2 - 8, 5, len / 2 - 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, 0, 30, 26);
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4, 8, 24, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.save();
  ctx.translate(-6, -2);
  ctx.rotate(wingFlap);
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(-8, 2, 20, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Legs (running scissor).
  const legSwing = running ? Math.sin(t * 14) * 10 : 0;
  ctx.strokeStyle = PALETTE.turkeyBeak;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 22); ctx.lineTo(-8 + legSwing, 34);
  ctx.moveTo(8, 22); ctx.lineTo(8 - legSwing, 34);
  ctx.stroke();

  // Head + beak + wattle + eye.
  ctx.fillStyle = PALETTE.turkeyHead;
  ellipse(ctx, 24, -26, 13, 12);
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(34, -28); ctx.lineTo(48, -23); ctx.lineTo(34, -19);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(30, -14, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 28, -30, 2.6, 2.6);
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 29, -31, 1, 1);
  ctx.restore();
}

/** The farmer: straw hat, overalls, reaching arms, angry stride. */
function drawFarmer(ctx, x, t, running) {
  const bob = running ? Math.abs(Math.sin(t * 11)) * -6 : 0;
  const swing = running ? Math.sin(t * 11) * 12 : 0;
  ctx.save();
  ctx.translate(x, GROUND_Y + bob);
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52); ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(6, -52); ctx.lineTo(6 - swing, 0);
  ctx.stroke();
  // Body: overalls + shirt.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -20, -108, 40, 58, 10); ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundRect(ctx, -17, -84, 34, 36, 6); ctx.fill();
  // Reaching arms.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(14, -96); ctx.lineTo(44, -82 + Math.sin(t * 8) * 4);
  ctx.moveTo(14, -88); ctx.lineTo(40, -66);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 46, -81 + Math.sin(t * 8) * 4, 6, 6);
  ellipse(ctx, 42, -65, 6, 6);
  // Head + straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 0, -122, 14, 14);
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -130, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -136, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 5, -124, 2, 2);
  ellipse(ctx, 11, -124, 2, 2);
  ctx.restore();
}

function drawOven(ctx, o, t) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.fillStyle = PALETTE.ovenBody;
  roundRect(ctx, 0, 0, o.w, o.h, 8); ctx.fill();
  ctx.fillStyle = PALETTE.ovenDoor;
  roundRect(ctx, 12, 26, o.w - 24, 58, 6); ctx.fill();
  // Fire glow in the door window.
  const flick = 0.7 + Math.sin(t * 11 + o.x) * 0.3;
  ctx.fillStyle = `rgba(255, 122, 26, ${flick})`;
  roundRect(ctx, 22, 38, o.w - 44, 34, 4); ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(o.w / 2, 44);
  ctx.lineTo(o.w / 2 + 12, 66);
  ctx.lineTo(o.w / 2 - 12, 66);
  ctx.closePath(); ctx.fill();
  // Chimney + heat shimmer dots.
  ctx.fillStyle = PALETTE.ovenBody;
  ctx.fillRect(o.w - 26, -18, 20, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ellipse(ctx, o.w - 16, -26 - Math.sin(t * 5) * 4, 5, 5);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', o.w / 2, 16);
  ctx.restore();
}

function drawKnife(ctx, o) {
  ctx.save();
  ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
  ctx.rotate(o.spin);
  // Blade.
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-48, -9);
  ctx.lineTo(28, -11);
  ctx.lineTo(48, 0);
  ctx.lineTo(28, 11);
  ctx.lineTo(-48, 9);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#9aa5b1';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(24, 0); ctx.stroke();
  // Handle.
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, -48, -8, 22, 16, 5); ctx.fill();
  ctx.restore();
}

function drawHay(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.ellipse(o.w / 2, o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b98f2e';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.ellipse(o.w / 2, o.h / 2, o.w / 2 - 8, o.h / 2 - 8 + i * 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCorn(ctx, c, t) {
  const y = c.y + Math.sin(c.bob) * 5;
  ctx.save();
  ctx.translate(c.x, y);
  ctx.rotate(Math.sin(t * 3 + c.bob) * 0.15);
  ctx.fillStyle = PALETTE.cornLeaf;
  ctx.beginPath();
  ctx.ellipse(-10, 4, 8, 4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  roundRect(ctx, -8, -14, 18, 26, 8); ctx.fill();
  ctx.fillStyle = '#e8a90c';
  for (let r = 0; r < 3; r += 1) {
    ctx.fillRect(-5, -10 + r * 8, 12, 2);
  }
  ctx.restore();
}

function drawBackground(ctx, world) {
  const t = world.time;
  const scroll = world.scrollPx;
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Sun.
  ctx.fillStyle = PALETTE.sun;
  ellipse(ctx, 1050, 110, 52, 52);
  ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
  ellipse(ctx, 1050, 110, 78, 78);
  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255, 246, 224, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - scroll * 0.08 + t * 6) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 64, 20);
    ellipse(ctx, cx + 44, cy + 6, 44, 16);
    ellipse(ctx, cx - 46, cy + 8, 40, 14);
  }
  // Far hill + barn silhouette.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(320, 430, 640, 505);
  ctx.quadraticCurveTo(960, 570, 1280, 480);
  ctx.lineTo(1280, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath(); ctx.fill();
  const barnX = 980 - (scroll * 0.12 % 1600);
  ctx.fillStyle = PALETTE.barn;
  ctx.fillRect(barnX, 420, 150, 100);
  ctx.fillStyle = PALETTE.barnRoof;
  ctx.beginPath();
  ctx.moveTo(barnX - 10, 424); ctx.lineTo(barnX + 75, 370); ctx.lineTo(barnX + 160, 424);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(barnX + 60, 460, 30, 60);
  // Near hill.
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 580);
  ctx.quadraticCurveTo(400, 520, 800, 575);
  ctx.quadraticCurveTo(1080, 610, 1280, 560);
  ctx.lineTo(1280, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath(); ctx.fill();
  // Ground.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = PALETTE.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 6);
  // Fence posts scrolling by.
  ctx.fillStyle = PALETTE.fence;
  const fenceOff = scroll % 120;
  for (let x = -fenceOff; x < VIEW_WIDTH + 120; x += 120) {
    ctx.fillRect(x, GROUND_Y - 46, 10, 46);
  }
  ctx.fillRect(0, GROUND_Y - 40, VIEW_WIDTH, 6);
  ctx.fillRect(0, GROUND_Y - 22, VIEW_WIDTH, 6);
  // Grass tufts.
  ctx.strokeStyle = '#7fae56';
  ctx.lineWidth = 3;
  for (let x = -((scroll * 0.9) % 90); x < VIEW_WIDTH + 90; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 58);
    ctx.lineTo(x + 5, GROUND_Y + 44);
    ctx.moveTo(x + 10, GROUND_Y + 58);
    ctx.lineTo(x + 14, GROUND_Y + 46);
    ctx.stroke();
  }
  // Falling leaves.
  for (const leaf of world.leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.rot);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHUD(ctx, world) {
  const pct = Math.min(1, world.distanceM / GOAL_DISTANCE_M);
  ctx.save();
  // Top bar.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 16, 14, 420, 64, 12); ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${world.score}`, 32, 42);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`${Math.floor(world.distanceM)} m / ${GOAL_DISTANCE_M} m`, 32, 66);
  // Progress bar to freedom.
  ctx.fillStyle = 'rgba(255, 246, 224, 0.25)';
  roundRect(ctx, 452, 24, 380, 18, 9); ctx.fill();
  ctx.fillStyle = '#57c84d';
  roundRect(ctx, 452, 24, 380 * pct, 18, 9); ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ESCAPE', 642, 58);
  // Lives as hearts.
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px sans-serif';
  let hearts = '';
  for (let i = 0; i < 3; i += 1) hearts += i < world.lives ? '♥' : '♡';
  ctx.fillStyle = '#ff5e7a';
  ctx.fillText(hearts, 860, 44);
  // Danger meter: how close the farmer is.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 1060, 14, 204, 64, 12); ctx.fill();
  ctx.fillStyle = '#ffb3ab';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('FARMER', 1074, 34);
  ctx.fillStyle = 'rgba(255, 246, 224, 0.25)';
  roundRect(ctx, 1074, 42, 176, 14, 7); ctx.fill();
  ctx.fillStyle = world.danger > 65 ? PALETTE.danger : PALETTE.dangerOk;
  roundRect(ctx, 1074, 42, 176 * (world.danger / 100), 14, 7); ctx.fill();
  if (world.best > 0) {
    ctx.fillStyle = 'rgba(255, 246, 224, 0.95)';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'right';
    ctx.shadowColor = 'rgba(60, 20, 0, 0.9)';
    ctx.shadowBlur = 5;
    ctx.fillText(`BEST ${world.best}`, 1264, 96);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(30, 15, 4, 0.72)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.7)';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(60, 25, 0, 0.25)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Big turkey on the title.
  drawTurkey(ctx, 640, 300, world.time, 0, 0, false);
  ctx.fillStyle = '#fff6e0';
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px sans-serif';
  ctx.shadowColor = 'rgba(60, 20, 0, 0.8)';
  ctx.shadowBlur = 18;
  ctx.fillText('TURKEY RUN', 640, 130);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('Escape the feast — outrun the farmer!', 640, 178);
  panel(ctx, 330, 420, 620, 168);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '20px sans-serif';
  ctx.fillText('W / S or ↑ / ↓ — steer the turkey', 640, 462);
  ctx.fillText('SPACE or CLICK — flap upward', 640, 492);
  ctx.fillText('Dodge the OVEN and the CARVING KNIFE', 640, 522);
  ctx.fillText('Grab corn for points · Reach 1000 m to escape', 640, 552);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffd23f';
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) ctx.fillText('Press ENTER or CLICK to run!', 640, 640);
  if (world.best > 0) {
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#fff6e0';
    ctx.fillText(`Best score: ${world.best}`, 640, 676);
  }
  ctx.restore();
}

function drawEnd(ctx, world, won) {
  ctx.save();
  ctx.fillStyle = won ? 'rgba(20, 60, 20, 0.45)' : 'rgba(60, 10, 0, 0.5)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  panel(ctx, 290, 170, 700, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7dff8a' : '#ff8a7a';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(won ? 'ESCAPED!' : 'CAUGHT!', 640, 270);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '24px sans-serif';
  if (won) {
    ctx.fillText('The turkey made it 1000 m — Thanksgiving is cancelled!', 640, 322);
    ctx.fillText('No dinner tonight. The farm is far behind.', 640, 356);
  } else {
    ctx.fillText(world.overReason === 'caught'
      ? 'The farmer caught up… dinner is served.'
      : 'The feast wins this time.', 640, 322);
    ctx.fillText('The oven was already warm. Run again!', 640, 356);
  }
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`Score ${world.score}   ·   ${Math.floor(world.distanceM)} m`, 640, 420);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 22px sans-serif';
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) ctx.fillText('Press R or CLICK to run again', 640, 486);
  ctx.restore();
}

function drawPaused(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(30, 15, 4, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('PAUSED', 640, 340);
  ctx.font = '22px sans-serif';
  ctx.fillText('P or Esc to keep running · M to mute', 640, 392);
  ctx.restore();
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);

  if (world.screen === 'title') {
    drawTitle(ctx, world);
    ctx.restore();
    return;
  }

  // The farmer always runs behind the turkey once the run starts.
  if (world.screen !== 'title') {
    drawFarmer(ctx, world.farmerX(), world.time, world.screen === 'play');
  }
  for (const o of world.obstacles) {
    if (o.kind === 'oven') drawOven(ctx, o, world.time);
    else if (o.kind === 'knife') drawKnife(ctx, o);
    else drawHay(ctx, o);
  }
  for (const c of world.corns) drawCorn(ctx, c, world.time);
  // The turkey.
  drawTurkey(
    ctx, world.player.x, world.player.y, world.time,
    world.player.flapAnim, world.player.invulnerable, world.screen === 'play',
  );
  // Particles and floaters.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ellipse(ctx, pt.x, pt.y, pt.size, pt.size * 0.7);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  if (world.screen === 'play' || world.screen === 'paused') drawHUD(ctx, world);
  if (world.screen === 'over') drawEnd(ctx, world, false);
  if (world.screen === 'win') drawEnd(ctx, world, true);
  if (world.screen === 'paused') drawPaused(ctx, world);

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 40, ${world.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  ctx.restore();
}
