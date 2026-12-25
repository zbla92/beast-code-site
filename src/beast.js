const beast = document.querySelector('[data-beast]');

if (beast) {
  const threads = beast.querySelectorAll('.beast-load rect');
  const fan = beast.querySelector('.beast-fan');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  fetch('cores.json').then(r => r.json()).then(({ rows, busiest }) => {
    let at = 0;
    let timer;

    const draw = row => {
      const loads = [...row].map(c => parseInt(c, 36) / 35);
      threads.forEach((thread, i) => {
        thread.style.opacity = loads[i] ** 0.7;
      });
      const pace = 0.35 + 2.4 * loads.reduce((a, b) => a + b, 0) / loads.length;
      for (const spin of fan.getAnimations()) spin.updatePlaybackRate(pace);
    };

    const step = () => {
      draw(rows[at]);
      at = (at + 1) % rows.length;
    };

    const stop = () => clearInterval(timer);

    const play = () => {
      stop();
      if (still.matches) draw(rows[busiest]);
      else timer = setInterval(step, 500);
    };

    draw(rows[busiest]);
    still.addEventListener('change', play);
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) play();
      else stop();
    }).observe(beast);
  }).catch(() => {});
}
