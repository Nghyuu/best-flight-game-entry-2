// Lantern Coast Courier — flight model.
// A small, forgiving arcade model with real discipline: throttle sets target
// speed, banking turns the nose, pitch trades speed for height, slow flight
// stalls, and the ground is judged on sink rate, bank and alignment.
(function () {
  'use strict';
  var LC = window.LC = window.LC || {};

  LC.newPlane = function () {
    return {
      x: 0, z: -2600, alt: 0,          // metres east / north / above sea level
      heading: 0,                       // radians, 0 = north, clockwise
      pitch: 0, bank: 0,                // radians
      speed: 0,                         // m/s
      throttle: 0,                      // 0..1
      fuel: 100, damage: 0,
      airborne: false, crashed: false, landed: false,
      stall: false, prop: 0, shake: 0
    };
  };

  // control: {throttleUp, throttleDown, turn (-1..1), pitchIn (-1..1)}
  LC.stepFlight = function (p, control, dt, groundHeight) {
    if (p.crashed) return;
    if (control.throttleUp) p.throttle = Math.min(1, p.throttle + dt * 0.55);
    if (control.throttleDown) p.throttle = Math.max(0, p.throttle - dt * 0.7);
    if (p.fuel <= 0) { p.throttle = 0; p.fuel = 0; }

    var targetBank = control.turn * 0.85;
    p.bank += (targetBank - p.bank) * Math.min(1, dt * 3.2);
    var targetPitch = control.pitchIn * 0.34;
    p.pitch += (targetPitch - p.pitch) * Math.min(1, dt * 2.6);

    // Engine pulls speed toward a throttle equilibrium; pitch bleeds or adds.
    var equilibrium = p.throttle * 62;               // ~120 knots flat out
    p.speed += (equilibrium - p.speed) * Math.min(1, dt * 0.35);
    p.speed -= Math.sin(p.pitch) * 9.5 * dt;         // climb costs speed
    p.speed = Math.max(0, Math.min(78, p.speed));

    p.stall = p.airborne && p.speed < 21;
    var liftPitch = p.stall ? -0.22 : p.pitch;       // nose drops in a stall

    if (p.airborne) {
      var turnRate = Math.sin(p.bank) * 0.55 * Math.min(1, p.speed / 34);
      p.heading += turnRate * dt;
    } else {
      // On the ground the rudder still steers, gently, once rolling.
      p.heading += control.turn * 0.25 * Math.min(1, p.speed / 18) * dt;
      p.bank *= 0.8;
    }

    var climb = Math.sin(liftPitch) * p.speed;
    p.x += Math.sin(p.heading) * p.speed * dt;
    p.z += Math.cos(p.heading) * p.speed * dt;

    // Lift-off: enough speed and a touch of back pressure (or plenty of speed).
    if (!p.airborne && p.speed > 27 && (p.pitch > 0.05 || (p.speed > 40 && p.pitch > -0.02))) {
      p.airborne = true; p.landed = false;
    }
    if (p.airborne) p.alt += climb * dt; else climb = 0;

    var ground = groundHeight(p.x, p.z);
    if (p.alt <= ground && climb <= 0.5) { // climbing away: just lifted off
      var sink = -climb;
      if (p.airborne && (sink > 7.5 || Math.abs(p.bank) > 0.55)) {
        p.crashed = true; p.damage = 100; p.shake = 1;
      } else if (p.airborne && sink > 4.2) {
        p.damage = Math.min(96, p.damage + 34); p.shake = 0.7; // a thump
        p.airborne = false; p.landed = true;
      } else if (p.airborne) {
        p.airborne = false; p.landed = true; p.shake = Math.max(p.shake, 0.18);
      }
      p.alt = ground;
      if (!p.airborne) { p.pitch *= 0.7; }
    }

    if (p.fuel > 0) p.fuel = Math.max(0, p.fuel - dt * (0.12 + p.throttle * 0.55));
    p.prop += dt * (4 + p.throttle * 46);
    p.shake = Math.max(0, p.shake - dt * 1.6);
    // Keep the courier in the valley: soft turn-back warning handled by HUD,
    // hard clamp far out so nobody gets lost forever.
    var r = Math.hypot(p.x, p.z);
    if (r > 9000) { p.x *= 9000 / r; p.z *= 9000 / r; }
  };

  LC.headingDeg = function (p) {
    var d = p.heading * 180 / Math.PI % 360;
    return (d + 360) % 360;
  };
  LC.knots = function (p) { return p.speed * 1.944; };
  LC.feet = function (p) { return p.alt * 3.281; };
})();
