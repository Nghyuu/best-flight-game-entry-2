// Lantern Coast Courier — the aircraft, drawn large in chase view: a cream
// and teal mail plane with wingtip lanterns, seen from behind and above.
(function () {
  'use strict';
  var LC = window.LC = window.LC || {};

  LC.drawAircraft = function (ctx, W, H, p, t) {
    var cx = W / 2, cy = H * 0.60 - p.pitch * 130;
    var bob = Math.sin(t * 2.1) * 3;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.rotate(p.bank * 0.92);
    var S = W / 1280; // design scale

    // Soft shadow blob is drawn by the world pass; here: the plane itself.
    // Main wing (behind fuselage), slight dihedral, teal with cream tips.
    function wing(side) {
      ctx.save(); ctx.scale(side, 1);
      var g = ctx.createLinearGradient(0, 0, 330 * S, 0);
      g.addColorStop(0, '#1f7a78'); g.addColorStop(0.78, '#2a9d8f'); g.addColorStop(1, '#f2e3c2');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(18 * S, -16 * S);
      ctx.lineTo(318 * S, 26 * S);   // leading edge to tip
      ctx.quadraticCurveTo(338 * S, 34 * S, 330 * S, 52 * S);
      ctx.lineTo(40 * S, 62 * S);    // trailing edge back
      ctx.quadraticCurveTo(14 * S, 40 * S, 18 * S, -16 * S);
      ctx.fill();
      ctx.strokeStyle = 'rgba(16,40,44,0.45)'; ctx.lineWidth = 2 * S; ctx.stroke();
      // Aileron hinge line + rib stripes.
      ctx.strokeStyle = 'rgba(16,40,44,0.30)'; ctx.lineWidth = 1.6 * S;
      ctx.beginPath(); ctx.moveTo(120 * S, 8 * S); ctx.lineTo(322 * S, 44 * S); ctx.stroke();
      for (var i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo((40 + i * 48) * S, (-8 + i * 6) * S);
        ctx.lineTo((52 + i * 48) * S, (58 - i * 1) * S);
        ctx.stroke();
      }
      // Roundel.
      ctx.fillStyle = '#f6c177';
      ctx.beginPath(); ctx.arc(215 * S, 30 * S, 21 * S, 0, 7); ctx.fill();
      ctx.fillStyle = '#b6493f';
      ctx.beginPath(); ctx.arc(215 * S, 30 * S, 11 * S, 0, 7); ctx.fill();
      // Wingtip lantern, lit.
      var lg = ctx.createRadialGradient(332 * S, 44 * S, 2, 332 * S, 44 * S, 42 * S);
      lg.addColorStop(0, 'rgba(255,217,122,0.95)'); lg.addColorStop(1, 'rgba(255,217,122,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(332 * S, 44 * S, 42 * S, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(332 * S, 44 * S, 7 * S, 0, 7); ctx.fill();
      ctx.restore();
    }
    wing(-1); wing(1);

    // Tailplane.
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath();
    ctx.moveTo(-118 * S, 96 * S); ctx.lineTo(118 * S, 96 * S);
    ctx.lineTo(96 * S, 124 * S); ctx.lineTo(-96 * S, 124 * S);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(16,40,44,0.4)'; ctx.lineWidth = 2 * S; ctx.stroke();

    // Fuselage: tapering body from nose (far, up-screen) to tail (near).
    var fg = ctx.createLinearGradient(-46 * S, 0, 46 * S, 0);
    fg.addColorStop(0, '#c9b48c');
    fg.addColorStop(0.32, '#f6ecd8'); fg.addColorStop(0.55, '#fffaf0');
    fg.addColorStop(1, '#c9b48c');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(0, -178 * S);                                  // nose
    ctx.quadraticCurveTo(40 * S, -150 * S, 44 * S, -70 * S);
    ctx.quadraticCurveTo(46 * S, 20 * S, 30 * S, 92 * S);
    ctx.quadraticCurveTo(18 * S, 128 * S, 0, 132 * S);        // tail tip
    ctx.quadraticCurveTo(-18 * S, 128 * S, -30 * S, 92 * S);
    ctx.quadraticCurveTo(-46 * S, 20 * S, -44 * S, -70 * S);
    ctx.quadraticCurveTo(-40 * S, -150 * S, 0, -178 * S);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,40,0.5)'; ctx.lineWidth = 2 * S; ctx.stroke();

    // Teal cheatline + mail stripe.
    ctx.fillStyle = '#1f7a78';
    ctx.beginPath();
    ctx.moveTo(-43 * S, -38 * S); ctx.quadraticCurveTo(0, -18 * S, 43 * S, -38 * S);
    ctx.lineTo(40 * S, 2 * S); ctx.quadraticCurveTo(0, 20 * S, -40 * S, 2 * S);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6c177';
    ctx.font = 'bold ' + Math.round(17 * S) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MAIL', 0, 52 * S);

    // Canopy with a glint and the pilot's silhouette.
    var cg = ctx.createLinearGradient(0, -128 * S, 0, -52 * S);
    cg.addColorStop(0, '#bfe3f2'); cg.addColorStop(0.5, '#5d93b8'); cg.addColorStop(1, '#33566e');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(0, -88 * S, 27 * S, 42 * S, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#274b5c'; ctx.lineWidth = 2.5 * S; ctx.stroke();
    ctx.fillStyle = 'rgba(30,34,44,0.85)';
    ctx.beginPath(); ctx.arc(0, -78 * S, 12 * S, 0, 7); ctx.fill();      // head
    ctx.beginPath(); ctx.ellipse(0, -52 * S, 17 * S, 13 * S, 0, 0, 7); ctx.fill(); // shoulders
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-11 * S, -104 * S, 7 * S, 18 * S, 0.4, 0, 7); ctx.fill();

    // Vertical fin with a lantern emblem.
    ctx.fillStyle = '#b6493f';
    ctx.beginPath();
    ctx.moveTo(-5 * S, 58 * S); ctx.lineTo(6 * S, 58 * S);
    ctx.lineTo(10 * S, 128 * S); ctx.lineTo(-10 * S, 128 * S);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(0, 96 * S, 8 * S, 0, 7); ctx.fill();
    ctx.fillStyle = '#b6493f';
    ctx.beginPath(); ctx.arc(0, 96 * S, 3.6 * S, 0, 7); ctx.fill();

    // Propeller blur at the far nose + spinner.
    ctx.save();
    ctx.translate(0, -182 * S);
    ctx.fillStyle = 'rgba(40,44,52,0.20)';
    ctx.beginPath(); ctx.ellipse(0, 0, 86 * S, 15 * S, 0, 0, 7); ctx.fill();
    ctx.rotate(Math.sin(p.prop) * 0.24);
    ctx.fillStyle = 'rgba(52,40,30,0.75)';
    ctx.beginPath(); ctx.ellipse(0, 0, 84 * S, 6.5 * S, 0, 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#8c4a3f';
    ctx.beginPath(); ctx.arc(0, -180 * S, 9 * S, 0, 7); ctx.fill();

    // Fixed gear legs + spats, and a mail sack slung beneath.
    ctx.strokeStyle = '#3c4148'; ctx.lineWidth = 6 * S; ctx.lineCap = 'round';
    [-1, 1].forEach(function (side) {
      ctx.beginPath(); ctx.moveTo(side * 26 * S, 34 * S); ctx.lineTo(side * 58 * S, 92 * S); ctx.stroke();
      ctx.fillStyle = '#2a9d8f';
      ctx.beginPath(); ctx.ellipse(side * 60 * S, 100 * S, 13 * S, 21 * S, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#22262c';
      ctx.beginPath(); ctx.ellipse(side * 60 * S, 116 * S, 10 * S, 12 * S, 0, 0, 7); ctx.fill();
    });
    ctx.fillStyle = '#a9805a';
    ctx.beginPath(); ctx.ellipse(0, 66 * S, 19 * S, 24 * S, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7d5c3d'; ctx.lineWidth = 2 * S; ctx.stroke();
    ctx.fillStyle = '#5a4030';
    ctx.font = 'bold ' + Math.round(11 * S) + 'px Georgia, serif';
    ctx.fillText('POST', 0, 70 * S);

    if (p.damage > 55) { // smoke trail when badly hurt
      ctx.fillStyle = 'rgba(60,60,66,0.35)';
      for (var i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc((Math.sin(t * 7 + i) * 8) * S, (140 + i * 26) * S, (12 + i * 7) * S, 0, 7);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  // Ground shadow: a soft ellipse projected under the plane.
  LC.drawShadow = function (ctx, cam, p) {
    var g = cam.project(p.x, 5, p.z);
    if (!g) return;
    var h = Math.max(0, p.alt - LC.terrainHeight(p.x, p.z));
    var s = Math.max(6, 190 * g.scale * Math.max(0.25, 1 - h / 900));
    ctx.fillStyle = 'rgba(20,34,24,' + Math.max(0.05, 0.34 - h / 2600) + ')';
    ctx.beginPath(); ctx.ellipse(g.x, g.y, s, s * 0.26, 0, 0, 7); ctx.fill();
  };
})();
