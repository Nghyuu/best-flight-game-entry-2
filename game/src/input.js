// Lantern Coast Courier — keyboard and mouse input.
// W/S or Shift/Ctrl: throttle. A/D or ←/→: bank. ↑/↓: pitch (↓ climbs,
// like a real stick pulled back — and the help screen says so plainly).
// Mouse: hold and drag, or just move, to steer. SPACE drops the crate.
(function () {
  'use strict';
  var LC = window.LC = window.LC || {};
  var keys = {}, mouse = { x: 0.5, y: 0.5, down: false, seen: false };
  var pressed = {}; // one-shot keys, consumed by the loop

  LC.initInput = function (canvas, onAnyKey) {
    window.addEventListener('keydown', function (e) {
      var k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
      if (!keys[k]) pressed[k] = true;
      keys[k] = true;
      if (onAnyKey) onAnyKey(k);
    });
    window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width;
      mouse.y = (e.clientY - r.top) / r.height;
      mouse.seen = true;
    });
    canvas.addEventListener('mousedown', function () { mouse.down = true; if (onAnyKey) onAnyKey('click'); });
    window.addEventListener('mouseup', function () { mouse.down = false; });
  };

  LC.consumePress = function (k) {
    if (pressed[k]) { pressed[k] = false; return true; }
    return false;
  };
  LC.mouseState = function () { return mouse; };

  LC.readControls = function () {
    var turn = 0, pitchIn = 0;
    if (keys['a'] || keys['arrowleft']) turn -= 1;
    if (keys['d'] || keys['arrowright']) turn += 1;
    if (keys['arrowdown'] || keys['k']) pitchIn += 1;   // pull back: climb
    if (keys['arrowup'] || keys['i']) pitchIn -= 1;     // push forward: descend
    if (mouse.seen && mouse.down) {
      turn += Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
      pitchIn += Math.max(-1, Math.min(1, (mouse.y - 0.5) * 2.6));
    }
    return {
      throttleUp: !!(keys['w'] || keys['shift']),
      throttleDown: !!(keys['s'] || keys['control']),
      turn: Math.max(-1, Math.min(1, turn)),
      pitchIn: Math.max(-1, Math.min(1, pitchIn))
    };
  };
})();
