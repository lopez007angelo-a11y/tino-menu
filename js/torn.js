// Genera bordes de "papel rasgado" (como los paneles verdes de Tino) en variables CSS.
(function () {
  let s = 7;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  function edge(depth) {
    const top = [], bot = [];
    for (let x = 0; x <= 100; x += 2.5) top.push(`${x}% ${(r() * depth).toFixed(1)}px`);
    for (let x = 100; x >= 0; x -= 2.5) bot.push(`${x}% calc(100% - ${(r() * depth).toFixed(1)}px)`);
    return `polygon(${top.concat(bot).join(',')})`;
  }
  const root = document.documentElement.style;
  root.setProperty('--torn', edge(7));
  root.setProperty('--torn-b', edge(9));
  root.setProperty('--torn-c', edge(12));
})();
