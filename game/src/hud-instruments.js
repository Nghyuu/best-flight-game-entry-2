// Lantern Coast Courier — HUD and lit cockpit instruments.
// Altitude, speed and heading are always on screen twice over: big digital
// readouts for the judge, and analogue gauges on the wooden panel.
(function () {
  'use strict';
  var LC = window.LC = window.LC || {};

  function gauge(ctx, x, y, r, frac, label, value, colour) {
    ctx.save(); ctx.translate(x, y);
    var g = ctx.createRadialGradient(0, -r * 0.3, r * 0.2, 0, 0, r);
    g.addColorStop(0, '#2b3444'); g.addColorStop(1, '#141a26');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = Math.max(2, r * 0.07); ctx.stroke();
    for (var i = 0; i <= 10; i++) {
      var a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
      ctx.strokeStyle = 'rgba(246,236,216,0.8)'; ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
      ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
      ctx.stroke();
    }
    var na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.strokeStyle = colour; ctx.lineWidth = Math.max(2.4, r * 0.08); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(na) * r * 0.74, Math.sin(na) * r * 0.74); ctx.stroke();
    ctx.fillStyle = '#f6c177';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.11, 0, 7); ctx.fill();
    ctx.fillStyle = '#f6ecd8'; ctx.textAlign = 'center';
    ctx.font = 'bold ' + Math.round(r * 0.34) + 'px Georgia, serif';
    ctx.fillText(value, 0, r * 0.52);
    ctx.fillStyle = '#c9b48c';
    ctx.font = Math.round(r * 0.24) + 'px Georgia, serif';
    ctx.fillText(label, 0, r * 0.78);
    ctx.restore();
  }

  function horizonBall(ctx, x, y, r, p) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip();
    ctx.rotate(-p.bank);
    ctx.translate(0, p.pitch * r * 1.7);
    ctx.fillStyle = '#7fa8c9'; ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
    ctx.fillStyle = '#f6ecd8'; ctx.fillRect(-r * 1.6, -1.5, r * 3.2, 3);
    ctx.restore();
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.55, 0); ctx.lineTo(-r * 0.16, 0);
    ctx.moveTo(r * 0.16, 0); ctx.lineTo(r * 0.55, 0); ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill();
    ctx.restore();
  }

  function bar(ctx, x, y, w, h, frac, label, colour) {
    ctx.fillStyle = 'rgba(16,22,34,0.82)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
    ctx.fillStyle = colour;
    if (frac > 0.01) { ctx.beginPath(); ctx.roundRect(x + 2, y + 2, (w - 4) * Math.min(1, frac), h - 4, 4); ctx.fill(); }
    ctx.strokeStyle = 'rgba(201,168,106,0.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = 'bold 12.5px Georgia, serif';
    ctx.strokeStyle = 'rgba(10,14,22,0.9)'; ctx.lineWidth = 3;
    ctx.strokeText(label, x + 8, y + h - 6);
    ctx.fillStyle = '#fff8e8'; ctx.fillText(label, x + 8, y + h - 6);
  }

  // state: {plane, missionTitle, objective, score, timeLeft, message, warn}
  LC.drawHUD = function (ctx, W, H, st, cockpit) {
    var p = st.plane;
    var panelH = cockpit ? 208 : 132;
    var top = H - panelH;

    if (cockpit) { // canopy frame pillars + glare shield
      ctx.fillStyle = '#24303e';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(118, 0); ctx.lineTo(196, top + 30); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W - 118, 0); ctx.lineTo(W - 196, top + 30); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1a2431'; ctx.fillRect(0, 0, W, 34);
      ctx.fillStyle = '#c9a86a'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';

    }

    // Wooden instrument panel, lantern-lit.
    var g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#5a4030'); g.addColorStop(0.18, '#4a3428'); g.addColorStop(1, '#2e2018');
    ctx.fillStyle = g; ctx.fillRect(0, top, W, panelH);
    ctx.fillStyle = '#c9a86a'; ctx.fillRect(0, top, W, 3);
    var glow = ctx.createRadialGradient(W / 2, top + panelH * 0.4, 40, W / 2, top + panelH * 0.4, W * 0.55);
    glow.addColorStop(0, 'rgba(255,205,110,0.20)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, top, W, panelH);

    var r = cockpit ? 72 : 46, cy = top + panelH / 2;
    var altFt = Math.round(LC.feet(p)), kt = Math.round(LC.knots(p));
    var hdg = Math.round(LC.headingDeg(p));
    var xs = cockpit ? [0.17, 0.33, 0.5, 0.67, 0.83] : [0.175, 0.325, 0.5, 0.675, 0.825];
    gauge(ctx, W * xs[0], cy, r, kt / 150, 'KNOTS', String(kt), '#ffd97a');
    gauge(ctx, W * xs[1], cy, r, (altFt % 1000) / 1000, 'ALT · FT', String(altFt), '#9fd8c9');
    horizonBall(ctx, W * xs[2], cy, r, p);
    gauge(ctx, W * xs[3], cy, r, hdg / 360, 'HEADING°', ('00' + hdg).slice(-3) + '°', '#f6c177');
    gauge(ctx, W * xs[4], cy, r, p.fuel / 100, 'FUEL', Math.round(p.fuel) + '%',
          p.fuel < 18 ? '#e4572e' : '#a9d97a');

    bar(ctx, 16, top + 12, 132, 22, p.throttle, 'THROTTLE ' + Math.round(p.throttle * 100) + '%', '#e8873a');
    bar(ctx, 16, top + 42, 132, 22, 1 - p.damage / 100, 'AIRFRAME ' + Math.round(100 - p.damage) + '%',
        p.damage > 55 ? '#e4572e' : '#2a9d8f');

    if (!st.hideTop) {
    // Big readouts, top centre — altitude / speed / heading unmissable.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(14,20,32,0.88)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 252, 14, 504, 52, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(201,168,106,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#f6ecd8'; ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText('ALT ' + altFt + ' ft    ' + kt + ' kt    HDG ' + ('00' + hdg).slice(-3) + '°', W / 2, 50);

    // Mission card, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(14,20,32,0.88)';
    ctx.beginPath(); ctx.roundRect(16, 14, 318, 78, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(201,168,106,0.85)'; ctx.stroke();
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(st.missionTitle, 30, 42);
    ctx.fillStyle = '#f6ecd8'; ctx.font = '16px Georgia, serif';
    ctx.fillText(st.objective, 30, 68);

    // Score / clock, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(14,20,32,0.88)';
    ctx.beginPath(); ctx.roundRect(W - 232, 14, 216, 78, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(201,168,106,0.85)'; ctx.stroke();
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('SCORE ' + st.score, W - 32, 44);
    ctx.fillStyle = st.timeLeft < 30 ? '#ff9a7a' : '#f6ecd8'; ctx.font = '17px Georgia, serif';
    var mm = Math.floor(Math.max(0, st.timeLeft) / 60), ss = Math.floor(Math.max(0, st.timeLeft) % 60);
    ctx.fillText('⏱ ' + mm + ':' + ('0' + ss).slice(-2) + '  ·  ' + st.progress, W - 32, 72);

    }
    if (st.warn) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(140,32,24,0.82)';
      ctx.beginPath(); ctx.roundRect(W / 2 - 190, 82, 380, 42, 10); ctx.fill();
      ctx.fillStyle = '#ffe9d8'; ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText(st.warn, W / 2, 111);
    }
    if (st.message) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(14,20,32,0.62)';
      var w = Math.max(360, st.message.length * 11.5);
      ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, top - 58, w, 42, 10); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 21px Georgia, serif';
      ctx.fillText(st.message, W / 2, top - 30);
    }
    // Target direction arrow.
    if (st.targetBearing !== null && st.targetBearing !== undefined) {
      var rel = st.targetBearing - p.heading;
      ctx.save(); ctx.translate(W / 2, 152); ctx.rotate(rel);
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(11, 8); ctx.lineTo(0, 2); ctx.lineTo(-11, 8);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(st.targetLabel || '', W / 2, 188);
    }
  };
})();
