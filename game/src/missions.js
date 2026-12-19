// Lantern Coast Courier — three sorties with different goals:
//  1. Lantern Ring Run: thread eight glowing rings over coast, river and town.
//  2. Parcel for Lanternwick: drop the mail crate on the town green, come home.
//  3. Dawn Landing: a short circuit and a gentle touchdown on the strip.
(function () {
  'use strict';
  var LC = window.LC = window.LC || {};

  LC.RINGS = [
    { x: 0,     z: -700,  alt: 150 }, { x: 650,   z: 250,   alt: 210 },
    { x: 1500,  z: 950,   alt: 260 }, { x: 2050,  z: 1750,  alt: 300 },
    { x: 1150,  z: 2350,  alt: 260 }, { x: -150,  z: 2050,  alt: 215 },
    { x: -1250, z: 1250,  alt: 180 }, { x: -1650, z: 150,   alt: 150 }
  ];
  LC.RING_RADIUS = 95;

  LC.MISSIONS = [
    { id: 'rings', title: '1 · Lantern Ring Run', time: 300,
      brief: 'Thread all 8 lantern rings, then land back on the strip.',
      detail: 'Follow the golden arrow. Rings glow green once threaded.' },
    { id: 'parcel', title: '2 · Parcel for Lanternwick', time: 300,
      brief: 'Drop the mail crate on the town green (SPACE), then land home.',
      detail: 'Fly low over the red target in Lanternwick and press SPACE.' },
    { id: 'landing', title: '3 · Dawn Landing', time: 210,
      brief: 'Take off, fly the circuit, and grease the landing.',
      detail: 'Touch down gently on the runway, heading north, under 6 m/s sink.' }
  ];

  LC.newMission = function (index) {
    var def = LC.MISSIONS[index];
    return {
      def: def, index: index, score: 0, timeLeft: def.time,
      ring: 0, dropped: false, crate: null, tookOff: false,
      phase: 'fly', done: false, won: false, reason: '',
      message: def.brief, messageT: 7
    };
  };

  function dist2d(a, x, z) { return Math.hypot(a.x - x, a.z - z); }
  function onRunway(p) {
    return Math.abs(p.x - LC.RUNWAY.x) < LC.RUNWAY.halfWidth &&
           p.z > LC.RUNWAY.z0 && p.z < LC.RUNWAY.z1;
  }
  LC.onRunway = onRunway;

  // Returns events for sound: 'ring' | 'drop' | 'win' | 'lose' | null
  LC.stepMission = function (m, p, dt, dropPressed) {
    if (m.done) return null;
    m.timeLeft -= dt;
    m.messageT = Math.max(0, m.messageT - dt);
    if (p.airborne) m.tookOff = true;
    var event = null;

    if (p.crashed) return finish(m, false, 'The courier came down hard. The lanterns will be relit tomorrow.');
    if (m.timeLeft <= 0) return finish(m, false, 'Dawn has fully broken — the mail run is called off.');
    if (p.fuel <= 0 && !p.airborne && p.speed < 2)
      return finish(m, false, 'Out of fuel on the ground. So close, yet so far from the strip.');

    if (m.def.id === 'rings' && m.phase === 'fly') {
      var ring = LC.RINGS[m.ring];
      if (ring && dist2d(p, ring.x, ring.z) < LC.RING_RADIUS &&
          Math.abs(p.alt - ring.alt) < 85) {
        m.ring++; m.score += 250; event = 'ring';
        if (m.ring >= LC.RINGS.length) {
          m.phase = 'land'; m.message = 'All rings threaded! Bring her home to the strip.';
        } else m.message = 'Ring ' + m.ring + ' of ' + LC.RINGS.length + ' — lovely flying!';
        m.messageT = 4;
      }
    }
    if (m.def.id === 'parcel' && m.phase === 'fly' && dropPressed && p.airborne && !m.dropped) {
      m.dropped = true; event = 'drop';
      m.crate = { x: p.x, z: p.z, alt: p.alt, vx: Math.sin(p.heading) * p.speed * 0.55,
                  vz: Math.cos(p.heading) * p.speed * 0.55, landed: false };
      m.message = 'Crate away! Watch it drift to the green…'; m.messageT = 4;
    }
    if (m.crate && !m.crate.landed) {
      var c = m.crate;
      c.alt -= 26 * dt; c.x += c.vx * dt; c.z += c.vz * dt;
      c.vx *= (1 - dt * 0.7); c.vz *= (1 - dt * 0.7);
      if (c.alt <= 0) {
        c.alt = 0; c.landed = true;
        var d = Math.hypot(c.x - LC.TOWN.x, c.z - LC.TOWN.z);
        if (d < 260) {
          m.score += Math.max(300, 1000 - Math.round(d * 2));
          m.phase = 'land'; m.message = 'Parcel delivered to Lanternwick! Now land at home.';
          event = 'ring';
        } else {
          m.message = 'The crate missed the green by ' + Math.round(d) + ' m. Land home anyway.';
          m.phase = 'land'; m.score += 100;
        }
        m.messageT = 5;
      }
    }
    if (m.def.id === 'landing' && m.phase === 'fly' && m.tookOff && p.alt > 120) {
      m.phase = 'land'; m.message = 'Circuit flown. Line up on the lanterns and land gently.';
      m.messageT = 5;
    }

    // Home landing completes every sortie.
    if (m.phase === 'land' && m.tookOff && !p.airborne && p.speed < 14) {
      if (onRunway(p)) {
        var bonus = Math.round(m.timeLeft) * 2 + Math.round(p.fuel) * 3 +
                    Math.round(100 - p.damage) * 4;
        m.score += 500 + bonus;
        return finish(m, true, 'Touchdown on the home strip. The valley wakes to its mail.');
      }
      if (p.speed < 2)
        return finish(m, false, 'Down safely, but not on the strip — the mail goes by cart today.');
    }
    return event;
  };

  function finish(m, won, reason) {
    m.done = true; m.won = won; m.reason = reason;
    return won ? 'win' : 'lose';
  }

  LC.missionObjective = function (m) {
    if (m.def.id === 'rings')
      return m.phase === 'fly' ? 'Thread ring ' + (m.ring + 1) + ' of ' + LC.RINGS.length
                               : 'Land on the home strip';
    if (m.def.id === 'parcel')
      return m.phase === 'fly' ? (m.dropped ? 'Crate falling…' : 'SPACE over the town green')
                               : 'Land on the home strip';
    return m.phase === 'fly' ? 'Climb above 400 ft' : 'Land gently, heading north';
  };
  LC.missionProgress = function (m) {
    if (m.def.id === 'rings') return '◯ ' + m.ring + '/' + LC.RINGS.length;
    if (m.def.id === 'parcel') return m.dropped ? '▣ dropped' : '▣ aboard';
    return m.phase === 'land' ? '✈ final' : '✈ circuit';
  };
  LC.missionTarget = function (m, p) {
    var t = null, label = '';
    if (m.def.id === 'rings' && m.phase === 'fly') {
      var r = LC.RINGS[m.ring]; t = r; label = 'RING ' + (m.ring + 1);
    } else if (m.def.id === 'parcel' && m.phase === 'fly' && !m.dropped) {
      t = LC.TOWN; label = 'LANTERNWICK';
    } else { t = { x: LC.RUNWAY.x, z: (LC.RUNWAY.z0 + LC.RUNWAY.z1) / 2 }; label = 'HOME STRIP'; }
    if (!t) return null;
    return { bearing: Math.atan2(t.x - p.x, t.z - p.z),
             label: label + ' · ' + Math.round(Math.hypot(t.x - p.x, t.z - p.z)) + ' m' };
  };

  // Glowing rings, the town target, and the falling crate.
  LC.drawTargets = function (ctx, cam, m, t) {
    if (m.def.id === 'rings') {
      LC.RINGS.forEach(function (ring, i) {
        var c = cam.project(ring.x, ring.alt, ring.z);
        if (!c || c.depth > 7000) return;
        var r = Math.max(4, LC.RING_RADIUS * c.scale);
        var isNext = i === m.ring && m.phase === 'fly';
        var doneRing = i < m.ring;
        ctx.save();
        ctx.strokeStyle = doneRing ? 'rgba(120,220,150,0.55)'
                        : isNext ? '#ffd97a' : 'rgba(255,190,110,0.75)';
        ctx.lineWidth = Math.max(2, (isNext ? 13 : 9) * c.scale);
        ctx.shadowColor = isNext ? '#ffb84d' : 'transparent';
        ctx.shadowBlur = isNext ? 26 : 0;
        ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.stroke();
        ctx.shadowBlur = 0;
        // Lanterns around the rim.
        for (var k = 0; k < 8; k++) {
          var a = k / 8 * Math.PI * 2 + t * (isNext ? 0.5 : 0.08);
          ctx.fillStyle = doneRing ? '#a9e8bb' : '#ffe9a8';
          ctx.beginPath();
          ctx.arc(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, Math.max(1.6, 6 * c.scale), 0, 7);
          ctx.fill();
        }
        if (isNext && r > 26) {
          ctx.fillStyle = '#fff3c4'; ctx.textAlign = 'center';
          ctx.font = 'bold ' + Math.round(Math.min(34, r * 0.4)) + 'px Georgia, serif';
          ctx.fillText(String(i + 1), c.x, c.y + r * 0.14);
        }
        ctx.restore();
      });
    }
    if (m.def.id === 'parcel' && m.phase === 'fly') {
      var p = cam.project(LC.TOWN.x, 4, LC.TOWN.z);
      if (p && p.depth < 7000) {
        var rr = Math.max(5, 240 * p.scale);
        ctx.save();
        ctx.strokeStyle = '#e4572e'; ctx.lineWidth = Math.max(2, 10 * p.scale);
        ctx.beginPath(); ctx.ellipse(p.x, p.y, rr, rr * 0.34, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = '#f6ecd8';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, rr * 0.55, rr * 0.19, 0, 0, 7); ctx.stroke();
        ctx.fillStyle = '#e4572e';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, rr * 0.18, rr * 0.07, 0, 0, 7); ctx.fill();
        ctx.restore();
      }
    }
    if (m.crate) {
      var cp = cam.project(m.crate.x, m.crate.alt, m.crate.z);
      if (cp) {
        var s = Math.max(3, 26 * cp.scale);
        ctx.fillStyle = '#a9805a'; ctx.fillRect(cp.x - s / 2, cp.y - s / 2, s, s);
        ctx.strokeStyle = '#7d5c3d'; ctx.lineWidth = 2; ctx.strokeRect(cp.x - s / 2, cp.y - s / 2, s, s);
        if (!m.crate.landed) { // little parachute
          ctx.fillStyle = '#b6493f';
          ctx.beginPath(); ctx.arc(cp.x, cp.y - s * 0.9, s * 0.95, Math.PI, 0); ctx.fill();
          ctx.strokeStyle = 'rgba(246,236,216,0.8)'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(cp.x - s * 0.95, cp.y - s * 0.9); ctx.lineTo(cp.x, cp.y - s / 2);
          ctx.moveTo(cp.x + s * 0.95, cp.y - s * 0.9); ctx.lineTo(cp.x, cp.y - s / 2); ctx.stroke();
        }
      }
    }
  };
})();
