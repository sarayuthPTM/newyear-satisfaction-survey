/**
 * แอนิเมชันละอองทองและประกายดาวปีใหม่บนส่วนหัว Hero (เบา ลื่นไหล ไม่รบกวนการกรอก)
 * หยุดอัตโนมัติหากผู้ใช้ตั้งค่า Reduced Motion หรือตอนสั่งพิมพ์
 */
(function () {
  function initCanvas(canvas) {
    if (!canvas || !canvas.getContext) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    var ctx = canvas.getContext('2d');
    var particles = [];
    var width = 0;
    var height = 0;
    var animId = null;

    function resize() {
      var parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.min(42, Math.max(18, Math.floor(width / 28)));
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 2.2 + 0.7,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -(Math.random() * 0.28 + 0.08),
          alpha: Math.random() * 0.65 + 0.2,
          twinkleSpeed: Math.random() * 0.025 + 0.012,
          phase: Math.random() * Math.PI * 2,
          kind: i % 5 === 0 ? 'star' : 'dot',
          color: i % 3 === 0 ? '254, 243, 199' : (i % 3 === 1 ? '251, 191, 36' : '191, 219, 254')
        });
      }
    }

    function drawStar(cx, cy, r, alpha, color) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(' + color + ',' + alpha + ')';
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.2);
      ctx.quadraticCurveTo(0, 0, r * 2.2, 0);
      ctx.quadraticCurveTo(0, 0, 0, r * 2.2);
      ctx.quadraticCurveTo(0, 0, -r * 2.2, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r * 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function step() {
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.twinkleSpeed;
        var a = Math.max(0.08, Math.min(0.95, p.alpha * (0.65 + 0.35 * Math.sin(p.phase))));

        if (p.y < -12) { p.y = height + 10; p.x = Math.random() * width; }
        if (p.x < -12) p.x = width + 10;
        if (p.x > width + 12) p.x = -10;

        if (p.kind === 'star') {
          drawStar(p.x, p.y, p.r, a, p.color);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + p.color + ',' + a + ')';
          ctx.fill();
        }
      }
      animId = window.requestAnimationFrame(step);
    }

    resize();
    step();

    window.addEventListener('resize', resize);
    window.addEventListener('beforeprint', function () {
      if (animId) cancelAnimationFrame(animId);
    });
    window.addEventListener('afterprint', function () {
      if (animId) cancelAnimationFrame(animId);
      step();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.hero-festive-canvas').forEach(initCanvas);
  });
})();
