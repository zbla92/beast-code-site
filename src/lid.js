const hero = document.querySelector('[data-lid]');

if (hero) {
  const staged = matchMedia('(min-width: 721px) and (min-height: 600px) and (min-aspect-ratio: 1) and (prefers-reduced-motion: no-preference)');

  const progress = () => {
    const { top, height } = hero.getBoundingClientRect();
    return Math.min(1, Math.max(0, -top / (height - innerHeight)));
  };

  if (matchMedia('(max-width: 720px) and (prefers-reduced-motion: no-preference)').matches) {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      hero.classList.remove('armed');
      seen.disconnect();
    }, { rootMargin: '0px 0px -30% 0px' });

    hero.classList.add('armed');
    seen.observe(hero.querySelector('.phone'));
  }

  hero.querySelector('.hero-copy').addEventListener('focusin', (event) => {
    if (staged.matches && event.target.matches(':focus-visible') && progress() > 0.04) hero.scrollIntoView();
  });

  if (!CSS.supports('animation-timeline: view()')) {
    let frame = 0;

    const draw = () => {
      frame = 0;
      if (staged.matches) hero.style.setProperty('--lid', progress().toFixed(4));
      else hero.style.removeProperty('--lid');
    };

    const queue = () => {
      frame ||= requestAnimationFrame(draw);
    };

    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    staged.addEventListener('change', queue);
    draw();
  }
}
