const SCRUB_QUERY = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';

type SceneDetail = { key: number; lcd: [string, string]; progress: number };

function init(scene: HTMLElement) {
  const keys = [...scene.querySelectorAll<HTMLElement>('.phone-key')];
  const panels = [...scene.querySelectorAll<HTMLElement>('[data-panel]')];
  const lcdBox = scene.querySelector<HTMLElement>('[data-lcd]');
  const line1 = scene.querySelector<HTMLElement>('[data-lcd-1]');
  const line2 = scene.querySelector<HTMLElement>('[data-lcd-2]');
  const timeEl = scene.querySelector<HTMLElement>('[data-lcd-time]');
  const model = scene.querySelector<HTMLElement>('[data-phone-model]');
  const tilt = scene.querySelector<HTMLElement>('[data-phone-tilt]');
  const stage = scene.querySelector<HTMLElement>('.scene-phone__stage');
  if (!line1 || !line2 || !lcdBox) return;

  const idle: [string, string] = [line1.textContent ?? '', line2.textContent ?? ''];
  const scrub = window.matchMedia(SCRUB_QUERY);
  let current = 0;
  let currentLcd: [string, string] = idle;
  let progress = 0;
  let swapTimer = 0;

  const announce = (key: number, lcd: [string, string]) => {
    window.dispatchEvent(
      new CustomEvent<SceneDetail>('mv:scene', { detail: { key, lcd, progress } }),
    );
  };

  const setKey = (n: number) => {
    if (n === current) return;
    current = n;
    scene.dataset.key = String(n);
    keys.forEach((k, i) => {
      k.dataset.state = i + 1 === n ? 'active' : i + 1 < n ? 'lit' : 'off';
    });
    const panel = n > 0 ? panels[n - 1] : undefined;
    const lcd: [string, string] = panel
      ? [panel.getAttribute('data-lcd-1') ?? '', panel.getAttribute('data-lcd-2') ?? '']
      : idle;
    currentLcd = lcd;
    lcdBox.dataset.swap = 'out';
    window.clearTimeout(swapTimer);
    swapTimer = window.setTimeout(() => {
      line1.textContent = lcd[0];
      line2.textContent = lcd[1];
      delete lcdBox.dataset.swap;
    }, 60);
    announce(n, lcd);
  };

  const locate = () => {
    if (!scrub.matches) return;
    const mid = window.innerHeight / 2;
    let found = 0;
    panels.forEach((p, i) => {
      const r = p.getBoundingClientRect();
      if (r.top + r.height / 2 <= mid) found = i + 1;
    });
    setKey(found);
  };

  const io = new IntersectionObserver(locate, { rootMargin: '-50% 0px -50% 0px' });
  panels.forEach((p) => io.observe(p));
  scrub.addEventListener('change', () => {
    if (scrub.matches) locate();
    else setKey(0);
  });

  const tick = () => {
    if (!timeEl) return;
    timeEl.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };
  tick();
  window.setInterval(() => {
    if (document.visibilityState === 'visible') tick();
  }, 30_000);

  if (
    tilt &&
    stage &&
    window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches
  ) {
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    const loop = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      tilt.style.transform = `rotateX(${(-cy).toFixed(2)}deg) rotateY(${cx.toFixed(2)}deg)`;
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.01 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 8;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 8;
      kick();
    });
    stage.addEventListener('pointerleave', () => {
      tx = 0;
      ty = 0;
      kick();
    });
  }

  let scrubLoaded = false;
  const loadScrub = async () => {
    if (scrubLoaded || !model || !scrub.matches) return;
    scrubLoaded = true;
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add(SCRUB_QUERY, () => {
      gsap.fromTo(
        model,
        { rotationX: 8, rotationY: -18, y: 0 },
        {
          rotationX: 8,
          rotationY: -4,
          y: 24,
          ease: 'none',
          scrollTrigger: {
            trigger: scene,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            onUpdate: (self) => {
              progress = self.progress;
              window.dispatchEvent(
                new CustomEvent<SceneDetail>('mv:scene', {
                  detail: { key: current, lcd: currentLcd, progress },
                }),
              );
            },
          },
        },
      );
      void document.fonts.ready.then(() => ScrollTrigger.refresh());
      return () => {
        if (model) gsap.set(model, { clearProps: 'transform' });
      };
    });
  };

  const arm = () => {
    const idleCall = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    idleCall(() => void loadScrub());
  };
  const near = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        near.disconnect();
        arm();
      }
    },
    { rootMargin: '800px 0px' },
  );
  near.observe(scene);
  scrub.addEventListener('change', () => {
    if (scrub.matches) arm();
  });
}

const scene = document.querySelector<HTMLElement>('[data-scene]');
if (scene) init(scene);
