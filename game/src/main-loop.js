// Lantern Coast Courier — main loop, screens and screenshot states.
// A dawn mail run over a coastal valley: thread lantern rings, drop a parcel
// on Lanternwick green, and always bring the little cream-and-teal courier
// home to the lantern-lit strip. ?shot=cover|cockpit|mission|landing poses
// the real game deterministically for screenshots.
(function () {
  'use strict';
  var LC = window.LC;
  var canvas = document.getElementById('sky');
  var ctx = canvas.getContext('2d');
  var W = 1280, H = 720;
  canvas.width = W; canvas.height = H;

  var params = new URLSearchParams(location.search);
  var shot = params.get('shot');
  var screen = 'title';           // title | help | play | pause | end
  var selected = 0;
  var plane = LC.newPlane();
  var mission = LC.newMission(0);
  var cockpit = false;
  var clock = 0, last = performance.now(), stallBeep = 0;

  function resetFlight(missionIndex) {
    plane = LC.newPlane();
    mission = LC.newMission(missionIndex);
    cockpit = false;
  }
  function startMission(i) {
    selected = i; resetFlight(i); screen = 'play';
    LC.audioStart(); LC.audioEvent('click');
  }

  // ---- deterministic screenshot poses (real renders, frozen state) ----
  function pose(name) {
    resetFlight(name === 'landing' ? 2 : 0);
    screen = 'play'; clock = 12.5;
    if (name === 'cover') {
      Object.assign(plane, { x: -140, z: -2250, alt: 168, heading: 0.16, bank: -0.17,
        pitch: 0.05, speed: 49, throttle: 0.82, fuel: 88, airborne: true });
      mission.ring = 0; mission.score = 0; mission.timeLeft = 262;
      mission.message = 'Thread the golden rings over the dawn valley!';
    } else if (name === 'cockpit') {
      cockpit = true;
      Object.assign(plane, { x: 980, z: 420, alt: 252, heading: 0.72, bank: 0.16,
        pitch: 0.02, speed: 52, throttle: 0.86, fuel: 74, airborne: true });
      mission.ring = 2; mission.score = 500; mission.timeLeft = 231;
      mission.message = 'Lanternwick below — ring three ahead.';
    } else if (name === 'mission') {
      Object.assign(plane, { x: -900, z: -1500, alt: 230, heading: 0.55, bank: -0.14,
        pitch: 0.03, speed: 47, throttle: 0.8, fuel: 92, airborne: true });
      screen = 'title'; selected = 0;
    } else if (name === 'landing') {
      Object.assign(plane, { x: 210, z: -3350, alt: 92, heading: -0.07, bank: 0.03,
        pitch: -0.045, speed: 31, throttle: 0.34, fuel: 61, airborne: true });
      mission.phase = 'land'; mission.tookOff = true;
      mission.score = 1250; mission.timeLeft = 96;
      mission.message = 'Final approach — ease her onto the lanterns.';
    }
    mission.messageT = 99;
  }
  if (shot) pose(shot);

  LC.initInput(canvas, function () { LC.audioStart(); });

  function handleKeys() {
    if (screen === 'title') {
      if (LC.consumePress('1')) startMission(0);
      else if (LC.consumePress('2')) startMission(1);
      else if (LC.consumePress('3')) startMission(2);
      else if (LC.consumePress('arrowdown') || LC.consumePress('s')) selected = (selected + 1) % 3;
      else if (LC.consumePress('arrowup') || LC.consumePress('w')) selected = (selected + 2) % 3;
      else if (LC.consumePress('enter') || LC.consumePress(' ')) startMission(selected);
      else if (LC.consumePress('h')) screen = 'help';
      else if (LC.consumePress('click')) {
        var m = LC.mouseState();
        for (var i = 0; i < 3; i++) {
          var y0 = 222 + i * 86;
          if (m.x * W > 330 && m.x * W < 950 && m.y * H > y0 && m.y * H < y0 + 74) startMission(i);
        }
      }
    } else if (screen === 'help') {
      if (LC.consumePress('h') || LC.consumePress('escape') || LC.consumePress('enter')) screen = 'title';
    } else if (screen === 'play') {
      if (LC.consumePress('p') || LC.consumePress('escape')) screen = 'pause';
      else if (LC.consumePress('r')) startMission(selected);
      else if (LC.consumePress('c')) cockpit = !cockpit;
      else if (LC.consumePress('m')) LC.audioToggleMute();
      else if (LC.consumePress('h')) screen = 'help';
    } else if (screen === 'pause') {
      if (LC.consumePress('p') || LC.consumePress('escape') || LC.consumePress('enter')) screen = 'play';
      else if (LC.consumePress('r')) startMission(selected);
    } else if (screen === 'end') {
      if (LC.consumePress('r') || LC.consumePress('enter')) startMission(selected);
      else if (LC.consumePress('escape') || LC.consumePress('t')) screen = 'title';
      else if (LC.consumePress('1')) startMission(0);
      else if (LC.consumePress('2')) startMission(1);
      else if (LC.consumePress('3')) startMission(2);
    }
  }

  function step(dt) {
    var control = LC.readControls();
    var wasAirborne = plane.airborne, prevDamage = plane.damage;
    LC.stepFlight(plane, control, dt, LC.terrainHeight);
    if (wasAirborne && !plane.airborne && !plane.crashed) LC.audioEvent('thump');
    if (plane.damage > prevDamage && !plane.crashed) LC.audioEvent('thump');
    var event = LC.stepMission(mission, plane, dt, LC.consumePress(' '));
    if (event) LC.audioEvent(event);
    if (plane.stall) { stallBeep -= dt; if (stallBeep <= 0) { LC.audioEvent('stall'); stallBeep = 0.9; } }
    LC.audioUpdate(plane);
    if (mission.done) screen = 'end';
  }

  function warnText() {
    if (plane.crashed) return '✕ CRASHED';
    if (plane.stall) return '⚠ STALL — nose down, add power';
    if (plane.fuel <= 0) return '⚠ FUEL EMPTY — glide home';
    if (plane.fuel < 15) return '⚠ LOW FUEL';
    if (plane.airborne && plane.alt - LC.terrainHeight(plane.x, plane.z) < 26 && plane.speed > 30)
      return '⚠ TERRAIN — climb!';
    return '';
  }

  function render() {
    LC.drawSky(ctx, W, H, clock);
    var cam = LC.makeCamera(plane, W, H);
    ctx.save();
    ctx.translate(W / 2, H * 0.46);
    ctx.rotate(-plane.bank * 0.55);
    ctx.translate(-W / 2, -H * 0.46);
    // Overscan so the rolled horizon never shows a corner.
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1.18, 1.18); ctx.translate(-W / 2, -H / 2);
    LC.drawWorld(ctx, cam, W, H, clock);
    LC.drawShadow(ctx, cam, plane);
    LC.drawTargets(ctx, cam, mission, clock);
    ctx.restore();
    ctx.restore();

    if (cockpit) {
      // Engine cowl + prop blur low in frame; you are inside her now.
      ctx.fillStyle = '#1f7a78';
      ctx.beginPath(); ctx.ellipse(W / 2, H - 196, 150, 66, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(40,44,52,0.22)';
      ctx.beginPath(); ctx.ellipse(W / 2, H - 262, 215, 26, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8c4a3f';
      ctx.beginPath(); ctx.arc(W / 2, H - 262, 14, 0, 7); ctx.fill();
    } else {
      LC.drawAircraft(ctx, W, H, plane, clock);
    }

    var target = LC.missionTarget(mission, plane);
    LC.drawHUD(ctx, W, H, {
      plane: plane, missionTitle: mission.def.title,
      objective: LC.missionObjective(mission),
      score: mission.score, timeLeft: mission.timeLeft,
      progress: LC.missionProgress(mission),
      message: screen === 'play' && mission.messageT > 0 ? mission.message : '',
      warn: warnText(),
      targetBearing: screen === 'play' && target ? target.bearing : null,
      targetLabel: target ? target.label : '',
      hideTop: screen === 'title' || screen === 'help'
    }, cockpit);

    if (screen === 'title') drawTitle();
    else if (screen === 'help') drawHelp();
    else if (screen === 'pause') drawOverlay('Paused', 'The dawn waits for no courier… well, just this once.',
      ['P / Esc — resume', 'R — restart sortie', 'C — cockpit view · M — mute']);
    else if (screen === 'end') drawEnd();
  }

  function panel(x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(16,24,40,' + (alpha || 0.88) + ')';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; ctx.stroke();
  }
  function centre(text, y, font, colour) {
    ctx.textAlign = 'center'; ctx.font = font; ctx.fillStyle = colour;
    ctx.fillText(text, W / 2, y);
  }

  function drawTitle() {
    ctx.fillStyle = 'rgba(10,16,30,0.34)'; ctx.fillRect(0, 0, W, H);
    centre('✦  LANTERN COAST COURIER  ✦', 118, 'bold 58px Georgia, serif', '#fff3c4');
    centre('The dawn mail run over a coastal valley — rings, parcels and one little strip of lanterns.',
      156, 'italic 20px Georgia, serif', '#f6ecd8');
    centre('Choose your sortie — click, press 1 · 2 · 3, or ↑↓ + Enter',
      196, 'bold 19px Georgia, serif', '#ffd97a');
    LC.MISSIONS.forEach(function (def, i) {
      var y = 372 + i * 86 - 150; // cards sit above the instrument panel
      var active = i === selected;
      ctx.fillStyle = active ? 'rgba(64,52,30,0.94)' : 'rgba(16,24,40,0.88)';
      ctx.beginPath(); ctx.roundRect(330, y, 620, 74, 14); ctx.fill();
      ctx.strokeStyle = active ? '#ffd97a' : '#c9a86a'; ctx.lineWidth = active ? 3 : 1.6; ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText(def.title, 362, y + 32);
      ctx.fillStyle = '#f6ecd8'; ctx.font = '17px Georgia, serif';
      ctx.fillText(def.brief, 362, y + 58);
      ctx.textAlign = 'right'; ctx.fillStyle = '#c9b48c'; ctx.font = '15px Georgia, serif';
      ctx.fillText(Math.floor(def.time / 60) + ' min', 922, y + 32);
    });
    centre('W/S throttle · A/D bank · ↓ climb · ↑ descend · drag mouse to steer · SPACE drop · C cockpit · H help',
      512, '16px Georgia, serif', '#e8dcc0');
  }

  function drawHelp() {
    panel(290, 92, 700, 470, 0.94);
    centre('How to fly the courier', 148, 'bold 36px Georgia, serif', '#fff3c4');
    var lines = [
      ['W / S  (or Shift / Ctrl)', 'Throttle up / down — watch the gauge'],
      ['A / D  or  ← / →', 'Bank left / right; banking is how she turns'],
      ['↓  /  ↑', 'Pull back to climb / push forward to descend'],
      ['Mouse drag', 'Steer by dragging on the sky'],
      ['SPACE', 'Drop the mail crate (parcel sortie)'],
      ['C', 'Cockpit view with the full lit panel'],
      ['P · R · M · H', 'Pause · restart · mute · this help'],
      ['', ''],
      ['', 'Take off: full throttle, then ↓ gently past 55 kt.'],
      ['', 'Land: slow, level, gentle sink, on the lantern strip.'],
      ['', 'Too slow and she stalls; too steep and the airframe suffers.'],
      ['', 'Fuel is finite — the golden arrow always points to work,'],
      ['', 'then home. Every sortie ends with a landing.']
    ];
    lines.forEach(function (row, i) {
      var y = 196 + i * 27;
      ctx.textAlign = 'right'; ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 17px Georgia, serif';
      ctx.fillText(row[0], 560, y);
      ctx.textAlign = 'left'; ctx.fillStyle = '#f6ecd8'; ctx.font = '17px Georgia, serif';
      ctx.fillText(row[1], 584, y);
    });
    centre('H or Esc to return', 540, 'bold 17px Georgia, serif', '#c9b48c');
  }

  function drawOverlay(title, sub, lines) {
    ctx.fillStyle = 'rgba(10,16,30,0.45)'; ctx.fillRect(0, 0, W, H);
    panel(390, 210, 500, 240, 0.94);
    centre(title, 282, 'bold 44px Georgia, serif', '#fff3c4');
    centre(sub, 320, 'italic 17px Georgia, serif', '#f6ecd8');
    lines.forEach(function (line, i) {
      centre(line, 366 + i * 30, '18px Georgia, serif', '#ffd97a');
    });
  }

  function drawEnd() {
    ctx.fillStyle = mission.won ? 'rgba(24,40,26,0.42)' : 'rgba(44,18,16,0.48)';
    ctx.fillRect(0, 0, W, H);
    panel(340, 168, 600, 330, 0.95);
    centre(mission.won ? '✦ Sortie Complete ✦' : 'Sortie Lost', 240,
      'bold 48px Georgia, serif', mission.won ? '#ffe9a8' : '#ffb59a');
    centre(mission.def.title, 282, 'bold 21px Georgia, serif', '#ffd97a');
    // Wrap the reason over two lines if needed.
    var words = mission.reason.split(' '), line = '', lines = [];
    words.forEach(function (w) {
      if ((line + ' ' + w).length > 52) { lines.push(line); line = w; }
      else line = line ? line + ' ' + w : w;
    });
    lines.push(line);
    lines.forEach(function (l, i) { centre(l, 322 + i * 26, '18px Georgia, serif', '#f6ecd8'); });
    centre('SCORE  ' + mission.score, 322 + lines.length * 26 + 34,
      'bold 34px Georgia, serif', '#fff3c4');
    centre('Fuel ' + Math.round(plane.fuel) + '%  ·  Airframe ' + Math.round(100 - plane.damage) +
      '%  ·  Time left ' + Math.max(0, Math.round(mission.timeLeft)) + 's',
      322 + lines.length * 26 + 66, '16px Georgia, serif', '#c9b48c');
    centre('R — fly it again · 1/2/3 — another sortie · Esc — title',
      478, 'bold 17px Georgia, serif', '#ffd97a');
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!shot) {
      handleKeys();
      if (screen === 'play') { clock += dt; step(dt); }
      else if (screen === 'title' || screen === 'help') {
        clock += dt;
        // Gentle title flypast so the valley lives behind the cards.
        plane.heading += Math.sin(clock * 0.12) * 0.0006;
        plane.bank = Math.sin(clock * 0.35) * 0.13;
        plane.x += Math.sin(plane.heading) * 6 * dt;
        plane.z += Math.cos(plane.heading) * 6 * dt;
      }
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
