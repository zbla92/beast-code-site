const run = document.querySelector('[data-run]');

if (run) {
  const LENGTH = 47;
  const LAG = 2;
  const CPU = [22, 20, 24, 29, 14, 15, 20, 80, 23, 12, 11, 8, 78, 23, 9, 11, 14, 12, 16, 11, 9, 9, 13, 13, 15, 13, 9, 8, 13, 12, 9, 10, 24, 45, 45, 9, 7, 9, 18, 54];
  const MEM = [68, 68, 69, 68, 67, 67, 67, 71, 66, 66, 65, 64, 70, 67, 65, 66, 66, 67, 68, 67, 66, 65, 66, 66, 67, 68, 67, 67, 68, 68, 68, 66, 66, 67, 66, 66, 65, 65, 66, 69];
  const CORES = '25232122172116162549182419221617 22251823171915162929202417221315 27262226222318193536232821251718 31272728242721223854293325312121 17171216111509092224131711130809 18211316121511102120131712141010 20241720162014132742172317191314 78787880798078788587818378817779 27281823172116162947212820221516 21251114091107072016081307090505 17181014081206081816091209110606 15130808070705051211060906070504 76767676757573748786828876877274 19181927171914144651222717231216 14130809070807061117081207090506 14151112091108081618091309100708 16141316111309091744121511120809 16180912091107072718111208100707 17231316121511112831152112160911 21190912081106061924081108100506 14150912080906071313090907090707 12150809070906051314070907080606 21181113091207082125111409120708 15181114101209091921111412120909 19181316141512112425151813151012 15161013101209091735101309130908 12120911070906061814081108080607 12130710060806051411070806070506 16171014091308082433111509120809 16171113111208081819111410130808 12180911070907071512081009090607 17200712070906061621071006100606 26282226212418193331252622261920 45494445414536365551455143493739 44574343414338385256455043473840 15160809071007061513071006070606 09110608060805051013080805070605 17130709060705041322060805070505 20211620161814142224181915181615 52535153525346476566576354624751'.split(' ').map(line => line.match(/../g).map(Number));

  const all = name => [...run.querySelectorAll(`[data-${name}]`)];
  const one = name => run.querySelector(`[data-${name}]`);
  const between = (from, to, t) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  const ease = x => x * x * (3 - 2 * x);
  const spans = text => text.split(' ').map(part => {
    const [from, to] = part.split('-');
    return [+from, to ? +to : Infinity];
  });
  const inside = (list, t) => list.some(([from, to]) => t >= from && t < to);

  const switches = [
    ...all('on').map(el => [el, 'on', spans(el.dataset.on)]),
    ...all('ready').map(el => [el, 'ready', spans(el.dataset.ready)]),
    ...all('press').map(el => [el, 'press', [[+el.dataset.press, +el.dataset.press + 0.5]]]),
    ...all('dots').map(el => [el, 'square', [[+el.dataset.dots, Infinity]]]),
  ];
  const typed = all('type').map(el => {
    const [from, to] = el.dataset.type.split(' ').map(Number);
    return { el, from, to, text: el.textContent, shown: el.textContent.length };
  });
  const counts = all('count').map(el => ({ el, from: +el.dataset.count }));
  const steps = all('step').map(el => {
    const [from, rest] = el.dataset.step.split(' ').map(Number);
    return { el, item: el.parentElement, from, rest };
  });
  const mac = one('mac');
  const machine = one('machine');
  const ui = one('ui');
  const cursor = one('cursor');
  const cpu = one('cpu');
  const mem = one('mem');
  const track = one('run-track');
  const stage = one('run-stage');

  const bars = CORES[0].map(() => {
    const bar = document.createElement('span');
    bar.append(document.createElement('b'));
    one('cores').append(bar);
    return bar.firstChild;
  });

  const keys = {};
  for (const letters of ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', ' ']) {
    const row = document.createElement('p');
    for (const letter of letters) {
      keys[letter] = document.createElement('span');
      keys[letter].textContent = letter;
      row.append(keys[letter]);
    }
    one('keys').append(row);
  }

  const TURN = 1650;
  const RING = TURN * 5 / 3;
  const HALF = [[-10, -10], [-9, -8], [-8, -5.6], [-6.2, -1.3], [-3, 5], [1, 10.4], [4.4, 12], [6.4, 12], [8.2, 11.3], [9.3, 10.5], [10, 10]];
  const AT = [0, 0.11, 0.22, 0.32, 0.43, 0.54, 0.65, 0.7, 0.81, 0.92, 1];
  const at = (x, y, scale = 1) => ({ transform: `translate(${(x / 5).toFixed(3)}em, ${(y / 5).toFixed(3)}em) scale(${scale.toFixed(3)})` });
  const ring = k => Array.from({ length: 56 }, (_, i) => {
    const time = i / 55 * RING;
    const turn = 2 * Math.PI * (time / TURN + k / 3 + 1 / 12);
    const tilt = Math.sin(2 * Math.PI * time / RING);
    return at(-9 * Math.cos(turn), 5.2 * tilt * Math.sin(turn), 1 + 0.28 * Math.sin(turn));
  });
  const swing = (side, first) => {
    const path = HALF.map(([x, y], i) => ({ ...at(x * side * 0.62, y * side * (first ? 0.62 : -0.62)), offset: (AT[i] + (first ? 0 : 1)) / 2 }));
    return first ? [...path, { ...path[10], offset: 1 }] : [{ ...path[0], offset: 0 }, ...path];
  };
  const dots = all('dots').flatMap(el => [
    ['ring', RING, [0, 1, 2].map(ring)],
    ['four', 1234, [swing(1, true), swing(-1, true), swing(1, false), swing(-1, false)]],
  ].flatMap(([name, duration, paths]) => {
    const group = document.createElement('span');
    group.className = name;
    el.append(group);
    return paths.map(path => {
      const dot = document.createElement('b');
      group.append(dot);
      return dot.animate(path, { duration, iterations: Infinity });
    });
  }));

  const place = name => {
    let el = run.querySelector(`[data-hit="${name}"]`);
    let x = el.offsetWidth * 0.4;
    let y = el.offsetHeight * 0.5;
    for (; el && el !== ui; el = el.offsetParent) {
      x += el.offsetLeft;
      y += el.offsetTop;
    }
    return [x, y];
  };
  const mix = (a, b, x) => a.map((value, i) => value + (b[i] - value) * ease(x));

  const moving = matchMedia('(prefers-reduced-motion: no-preference)');
  const pinned = matchMedia('(min-height: 540px) and (prefers-reduced-motion: no-preference)');
  let now = 0;
  let seen = false;
  let frame = 0;
  let last = 0;
  let pressed;

  const draw = () => {
    for (const [el, name, list] of switches) {
      const on = inside(list, now);
      if (name === 'on' && now !== draw.now) {
        el.classList.toggle('new', on && now > draw.now && (el.classList.contains('new') || !el.classList.contains('on')));
      }
      el.classList.toggle(name, on);
    }
    draw.now = now;

    for (const item of typed) {
      const shown = Math.round(item.text.length * between(item.from, item.to, now));
      if (shown !== item.shown) {
        item.shown = shown;
        item.el.textContent = item.text.slice(0, shown);
      }
    }

    for (const { el, from } of counts) {
      const text = `${Math.max(0, Math.floor(now - from))}s`;
      if (el.textContent !== text) el.textContent = text;
    }

    const step = steps.findLast(({ from }) => now >= from);
    steps.forEach((other, i) => {
      other.item.classList.toggle('now', other === step);
      other.el.setAttribute('aria-current', other === step ? 'step' : 'false');
      if (other === step) {
        const end = steps[i + 1] ? steps[i + 1].from : LENGTH;
        other.item.style.setProperty('--done', between(step.from, end, now).toFixed(3));
      }
    });

    stage.dataset.step = steps.indexOf(step) + 1;

    const point = Math.floor(performance.now() / 700) % CORES.length;
    if (point !== draw.point) {
      draw.point = point;
      bars.forEach((bar, i) => {
        bar.style.transform = `scaleY(${CORES[point][i] / 100})`;
      });
      cpu.textContent = `${CPU[point]}%`;
      mem.textContent = `${MEM[point]}%`;
      machine.style.setProperty('--load', CPU[point] / 100);
    }

    const lid = now < 15 ? 1 - between(3.8, 6.4, now) : between(26.2, 28.8, now);
    if (lid !== draw.lid) mac.style.setProperty('--lid', draw.lid = lid);
    const up = ease(between(31.2, 33.6, now));
    if (up !== draw.up) stage.style.setProperty('--up', draw.up = up);

    if (now >= 18.4 && now < 26) {
      const start = [ui.offsetWidth * 0.62, ui.offsetHeight * 0.7];
      const [x, y] = now < 20.6
        ? mix(start, place('role'), between(18.6, 19.6, now))
        : now < 22 ? mix(place('role'), place('keep'), between(20.6, 21.5, now)) : draw.rest ?? [start[0], ui.offsetHeight * 0.6];
      draw.rest = [x, y];
      cursor.style.transform = `translate(${x}px, ${y}px)`;
    }

    const phone = typed.find(({ from }) => from === 37.2);
    const key = now >= 37.2 && now < 39.6 ? keys[phone.text[phone.shown - 1]?.toLowerCase()] : undefined;
    if (key !== pressed) {
      pressed?.classList.remove('press');
      key?.classList.add('press');
      pressed = key;
    }
  };

  const target = () => {
    const span = track.offsetHeight - stage.offsetHeight;
    const top = parseFloat(getComputedStyle(stage).top);
    return LENGTH * between(0, span, top - track.getBoundingClientRect().top);
  };

  const tick = time => {
    const passed = Math.min(0.05, Math.max(0, time - last) / 1000);
    last = time;
    if (pinned.matches) {
      const goal = target();
      const gap = (goal - now) * Math.exp(-4 * passed);
      now = Math.abs(gap) < 0.02 ? goal : goal - Math.min(LAG, Math.max(-LAG, gap));
    }
    draw();
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    const live = moving.matches && seen;
    run.classList.toggle('live', live);
    cancelAnimationFrame(frame);
    for (const dot of dots) live ? dot.play() : dot.pause();
    if (live) frame = requestAnimationFrame(tick);
  };

  const settle = () => {
    now = pinned.matches ? target() : 18.2;
    draw();
    update();
  };

  for (const { el, rest } of steps) {
    el.addEventListener('click', () => {
      if (pinned.matches) {
        const span = track.offsetHeight - stage.offsetHeight;
        scrollBy({ top: (rest - target()) / LENGTH * span, behavior: 'smooth' });
      } else {
        now = rest;
        draw();
      }
    });
  }

  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !seen) {
      if (pinned.matches) now = target();
      draw.now = undefined;
      draw();
    }
    seen = entry.isIntersecting;
    update();
  }).observe(stage);

  pinned.addEventListener('change', settle);
  settle();
}
