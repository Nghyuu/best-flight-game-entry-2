// Lantern Coast Courier — the valley: sea, fields, river, town, mountains,
// runway. Everything is projected from world metres with a simple pinhole
// camera sitting behind and above the aircraft (pseudo-3D chase view).
(function () {
  'use strict';
  var LC = window.LC = window.LC || {};

  LC.RUNWAY = { x: 0, z0: -2750, z1: -1250, halfWidth: 72 };
  LC.TOWN = { x: 1900, z: 700, name: 'Lanternwick' };

  // Deterministic scatter so every visit (and every screenshot) matches.
  var seed = 1917;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

  var fields = [], houses = [], trees = [], peaks = [], boats = [];
  var fieldColours = ['#7fae4c', '#a9bd55', '#d9b45c', '#5f9e57', '#c98f3d', '#8fbf6a', '#e3cd7a', '#6aa84f'];
  (function build() {
    var gx, gz;
    for (gx = -6; gx < 9; gx++) for (gz = -7; gz < 10; gz++) {
      var cx = gx * 620 + (rnd() - 0.5) * 120, cz = gz * 620 + (rnd() - 0.5) * 120;
      if (cx < -2500) continue;                                   // sea
      if (Math.abs(cx) < 560 && cz > -3300 && cz < -900) continue; // airfield
      fields.push({ x: cx, z: cz, w: 560 + rnd() * 160, d: 560 + rnd() * 160,
                    c: fieldColours[(rnd() * fieldColours.length) | 0] });
    }
    var i, a, r;
    for (i = 0; i < 90; i++) { // Lanternwick rooftops
      a = rnd() * Math.PI * 2; r = Math.pow(rnd(), 0.6) * 620;
      houses.push({ x: LC.TOWN.x + Math.cos(a) * r, z: LC.TOWN.z + Math.sin(a) * r * 0.8,
                    w: 34 + rnd() * 30, h: 22 + rnd() * 30,
                    roof: ['#a34a3a', '#7d4a63', '#b96a44', '#5d6e8c'][(rnd() * 4) | 0],
                    wall: ['#f2e3c2', '#e8d3ae', '#f6ecd8', '#dfc9a0'][(rnd() * 4) | 0] });
    }
    for (i = 0; i < 46; i++) // harbour cottages along the coast road
      houses.push({ x: -2250 + (rnd() - 0.5) * 160, z: -2400 + i * 118 + rnd() * 50,
                    w: 30 + rnd() * 22, h: 20 + rnd() * 18, roof: '#8c4a3f', wall: '#f4e8cf' });
    for (i = 0; i < 260; i++) {
      var tx = -2400 + rnd() * 6800, tz = -3600 + rnd() * 7600;
      if (Math.abs(tx) < 200 && tz > -3000 && tz < -1000) continue;
      trees.push({ x: tx, z: tz, s: 16 + rnd() * 22 });
    }
    for (i = 0; i < 26; i++) // northern + eastern ridge
      peaks.push({ x: -4200 + i * 380 + rnd() * 160, z: 5400 + rnd() * 800, h: 340 + rnd() * 380, w: 760 + rnd() * 520 });
    for (i = 0; i < 14; i++)
      peaks.push({ x: 5600 + rnd() * 800, z: -3400 + i * 620, h: 320 + rnd() * 360, w: 720 + rnd() * 480 });
    for (i = 0; i < 7; i++)
      boats.push({ x: -3400 - rnd() * 1800, z: -2600 + rnd() * 5200, s: 26 + rnd() * 30 });
  })();

  LC.terrainHeight = function (x, z) {
    var h = 0;
    if (z > 3900) h = Math.max(h, (z - 3900) * 0.16);
    if (x > 4300) h = Math.max(h, (x - 4300) * 0.15);
    return Math.min(h, 420);
  };

  // Camera + projection. view = {plane, W, H}
  LC.makeCamera = function (plane, W, H) {
    var back = 42, up = 14;
    var cam = {
      x: plane.x - Math.sin(plane.heading) * back,
      z: plane.z - Math.cos(plane.heading) * back,
      alt: plane.alt + up,
      heading: plane.heading, pitch: plane.pitch,
      cx: W / 2, horizon: H * 0.46, f: W * 0.52
    };
    cam.clamp = false;
    cam.project = function (x, y, z) {
      var dx = x - cam.x, dz = z - cam.z;
      var s = Math.sin(cam.heading), c = Math.cos(cam.heading);
      var fwd = dx * s + dz * c;
      var right = dx * c - dz * s;
      if (fwd < 6) { if (!cam.clamp) return null; fwd = 6; }
      var upv = (y - cam.alt) - fwd * Math.tan(cam.pitch * 0.55);
      return { x: cam.cx + right / fwd * cam.f, y: cam.horizon - upv / fwd * cam.f,
               depth: fwd, scale: cam.f / fwd };
    };
    return cam;
  };

  function poly(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function quad(ctx, cam, x, z, w, d, y, fill) {
    cam.clamp = true;
    var p = [cam.project(x - w / 2, y, z - d / 2), cam.project(x + w / 2, y, z - d / 2),
             cam.project(x + w / 2, y, z + d / 2), cam.project(x - w / 2, y, z + d / 2)];
    cam.clamp = false;
    if (p.every(function (q) { return q.depth <= 6; })) return;
    poly(ctx, p, fill);
  }

  LC.drawSky = function (ctx, W, H, t) {
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    g.addColorStop(0, '#2c4a7c'); g.addColorStop(0.45, '#7fa8c9');
    g.addColorStop(0.78, '#f6c177'); g.addColorStop(1, '#f9dc9a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Low dawn sun, east.
    var sun = ctx.createRadialGradient(W * 0.78, H * 0.34, 8, W * 0.78, H * 0.34, 190);
    sun.addColorStop(0, 'rgba(255,244,196,0.95)'); sun.addColorStop(0.25, 'rgba(255,214,140,0.55)');
    sun.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H * 0.7);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(W * 0.78, H * 0.34, 30, 0, 7); ctx.fill();
    // Drifting dawn clouds (deterministic drift from t).
    ctx.fillStyle = 'rgba(255,240,220,0.55)';
    for (var i = 0; i < 9; i++) {
      var cx = ((i * 337 + t * (4 + i)) % (W + 360)) - 180;
      var cy = 40 + (i * 47) % 150, s = 22 + (i * 23) % 36;
      ctx.beginPath();
      ctx.ellipse(cx, cy, s * 1.9, s * 0.42, 0, 0, 7);
      ctx.ellipse(cx + s * 0.8, cy - s * 0.28, s * 1.1, s * 0.4, 0, 0, 7);
      ctx.fill();
    }
  };

  // Draws ground, sea, river, fields, town, trees, peaks, runway.
  // Caller applies bank roll transform around screen centre.
  LC.drawWorld = function (ctx, cam, W, H, t) {
    var horizon = cam.horizon - Math.tan(cam.pitch * 0.55) * cam.f * 0 + 0;
    // Base land then sea to the west.
    var g = ctx.createLinearGradient(0, horizon - 60, 0, H + 200);
    g.addColorStop(0, '#8fae62'); g.addColorStop(1, '#4e7d3a');
    ctx.fillStyle = g; ctx.fillRect(-W, horizon - 40, W * 3, H * 2);
    quad(ctx, cam, -5200, 0, 5600, 13000, 0, '#2e6f9e');          // sea
    quad(ctx, cam, -5200, 0, 5600, 13000, 1, 'rgba(246,193,119,0.16)'); // dawn sheen
    quad(ctx, cam, -2520, 0, 240, 13000, 1, '#e8d9a8');           // beach

    var jobs = []; // {depth, draw} painter's algorithm, far first
    function job(x, z, fn) {
      var p = cam.project(x, 0, z); if (!p || p.depth > 9500) return;
      jobs.push({ depth: p.depth, fn: fn });
    }
    fields.forEach(function (f) { job(f.x, f.z, function () { quad(ctx, cam, f.x, f.z, f.w, f.d, 2, f.c); }); });
    boats.forEach(function (b) {
      job(b.x, b.z, function () {
        var p = cam.project(b.x, 0, b.z); if (!p) return;
        var s = Math.max(2, b.s * p.scale);
        ctx.fillStyle = '#f6ecd8';
        ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 1.6); ctx.lineTo(p.x + s * 0.8, p.y); ctx.lineTo(p.x - s * 0.2, p.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7d4a3a'; ctx.fillRect(p.x - s * 0.8, p.y, s * 1.7, s * 0.28);
      });
    });
    // River: a bright ribbon winding from the ridge to the sea.
    jobs.push({ depth: 1500, fn: function () {
      ctx.strokeStyle = '#4d97c4'; ctx.lineCap = 'round';
      for (var i = 0; i < 44; i++) {
        var z1 = 4200 - i * 190, z2 = z1 - 190;
        var x1 = 900 + Math.sin(z1 * 0.0009) * 900 - (4200 - z1) * 0.34;
        var x2 = 900 + Math.sin(z2 * 0.0009) * 900 - (4200 - z2) * 0.34;
        var a = cam.project(x1, 3, z1), b = cam.project(x2, 3, z2);
        if (!a || !b) continue;
        ctx.lineWidth = Math.max(1.5, 40 * a.scale);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }});
    peaks.forEach(function (pk) {
      job(pk.x, pk.z, function () {
        var base = cam.project(pk.x, 0, pk.z), top = cam.project(pk.x, pk.h, pk.z);
        var l = cam.project(pk.x - pk.w / 2, 0, pk.z), r = cam.project(pk.x + pk.w / 2, 0, pk.z);
        if (!base || !top || !l || !r) return;
        poly(ctx, [l, top, base], '#5d7186');
        poly(ctx, [base, top, r], '#47596c');
        var snowL = { x: top.x + (l.x - top.x) * 0.24, y: top.y + (l.y - top.y) * 0.24 };
        var snowR = { x: top.x + (r.x - top.x) * 0.24, y: top.y + (r.y - top.y) * 0.24 };
        poly(ctx, [snowL, top, snowR], '#f4f7fa');
      });
    });
    houses.forEach(function (hs) {
      job(hs.x, hs.z, function () {
        var p = cam.project(hs.x, 0, hs.z); if (!p) return;
        var w = Math.max(2, hs.w * p.scale), h = Math.max(2, hs.h * p.scale);
        ctx.fillStyle = hs.wall; ctx.fillRect(p.x - w / 2, p.y - h, w, h);
        ctx.fillStyle = hs.roof;
        ctx.beginPath(); ctx.moveTo(p.x - w * 0.62, p.y - h); ctx.lineTo(p.x, p.y - h * 1.55);
        ctx.lineTo(p.x + w * 0.62, p.y - h); ctx.closePath(); ctx.fill();
        if (w > 9) { ctx.fillStyle = '#ffd97a'; ctx.fillRect(p.x - w * 0.18, p.y - h * 0.62, w * 0.16, h * 0.2);
                     ctx.fillRect(p.x + w * 0.08, p.y - h * 0.62, w * 0.16, h * 0.2); }
      });
    });
    trees.forEach(function (tr) {
      job(tr.x, tr.z, function () {
        var p = cam.project(tr.x, 0, tr.z); if (!p) return;
        var s = Math.max(1.5, tr.s * p.scale);
        ctx.fillStyle = '#5a4030'; ctx.fillRect(p.x - s * 0.07, p.y - s * 0.5, s * 0.14, s * 0.5);
        ctx.fillStyle = '#2f6b35';
        ctx.beginPath(); ctx.arc(p.x, p.y - s * 0.85, s * 0.52, 0, 7); ctx.fill();
        ctx.fillStyle = '#3d8547';
        ctx.beginPath(); ctx.arc(p.x - s * 0.22, p.y - s * 1.05, s * 0.36, 0, 7); ctx.fill();
      });
    });
    // Runway: dark strip, threshold bars, centreline dashes, edge lanterns.
    jobs.push({ depth: 120, fn: function () {
      var R = LC.RUNWAY;
      quad(ctx, cam, R.x, (R.z0 + R.z1) / 2, R.halfWidth * 2 + 60, R.z1 - R.z0 + 160, 2, '#9aa578');
      quad(ctx, cam, R.x, (R.z0 + R.z1) / 2, R.halfWidth * 2, R.z1 - R.z0, 4, '#3c4148');
      for (var z = R.z0 + 90; z < R.z1 - 60; z += 150)
        quad(ctx, cam, R.x, z, 7, 74, 6, '#f4f1e4');
      for (var i = -3; i <= 3; i++) if (i !== 0)
        quad(ctx, cam, i * 12, R.z0 + 42, 6, 66, 6, '#f4f1e4');
      for (var lz = R.z0; lz <= R.z1; lz += 190) {
        [-R.halfWidth - 16, R.halfWidth + 16].forEach(function (lx) {
          var p = cam.project(lx, 6, lz); if (!p) return;
          var s = Math.min(13, Math.max(1.6, 7 * p.scale));
          ctx.fillStyle = 'rgba(255,205,110,0.35)';
          ctx.beginPath(); ctx.arc(p.x, p.y, s * 2.1, 0, 7); ctx.fill();
          ctx.fillStyle = '#ffd97a';
          ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, 7); ctx.fill();
        });
      }
    }});
    jobs.sort(function (a, b) { return b.depth - a.depth; });
    jobs.forEach(function (j) { j.fn(); });
  };
})();
