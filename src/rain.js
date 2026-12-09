// Faint falling-glyph backdrop (Matrix-style). Static when reduced motion is preferred.
export function startRain(canvas, { glyphs = 'AISI01ΑΙΣΙ', size = 18, bg = '5,7,15' } = {}) {
  const ctx = canvas.getContext('2d');
  let cols = [];
  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    cols = Array.from({ length: Math.ceil(canvas.width / size) }, () => Math.random() * -50);
    ctx.fillStyle = `rgb(${bg})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };
  const step = () => {
    ctx.fillStyle = `rgba(${bg},.12)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = `${size}px monospace`;
    cols.forEach((y, i) => {
      ctx.fillStyle = Math.random() < 0.04 ? '#d8ffe2' : '#00c43a';
      ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * size, y * size);
      cols[i] = y * size > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
    });
  };
  addEventListener('resize', resize);
  resize();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) for (let i = 0; i < 40; i++) step();
  else setInterval(step, 70);
}
