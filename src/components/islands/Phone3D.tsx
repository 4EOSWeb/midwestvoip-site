import { useEffect, useRef, useState } from 'preact/hooks';
import type { Phone3DController } from '~/lib/phone3d';

interface SceneDetail {
  key: number;
  lcd: [string, string];
  progress: number;
}

const HOTSPOTS = [
  {
    id: 'screen',
    label: 'Screen',
    x: 44,
    y: 43,
    text: 'Screen: shows who is calling, the time and the status of each line.',
  },
  {
    id: 'keys',
    label: 'Line keys',
    x: 77,
    y: 45,
    text: 'Line keys: programmable buttons for lines, coworkers and shortcuts.',
  },
  {
    id: 'handset',
    label: 'Handset',
    x: 24,
    y: 41,
    text: 'Handset: pick up to talk, or use a headset instead.',
  },
  {
    id: 'ports',
    label: 'Network ports',
    x: 54,
    y: 63,
    text: 'Network ports: one network cable carries calls and, with PoE, power to the phone.',
  },
] as const;

export function phone3dEligible(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = (q: string) => window.matchMedia(q).matches;
  if (mq('(prefers-reduced-motion: reduce)') || mq('(prefers-reduced-data: reduce)')) return false;
  if (!mq('(min-width: 1024px)')) return false;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return false;
  if ((nav.hardwareConcurrency ?? 0) < 4) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return false;
  }
  return true;
}

export default function Phone3D() {
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [openSpot, setOpenSpot] = useState<string | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const control = useRef<Phone3DController | null>(null);
  const sceneState = useRef<SceneDetail>({ key: 0, lcd: ['Midwest VoIP', 'Ready'], progress: 0 });

  useEffect(() => {
    if (!phone3dEligible()) return;
    const stage = document.querySelector<HTMLElement>('.scene-phone__stage');
    if (!stage) return;
    let timer = 0;
    const io = new IntersectionObserver((entries) => {
      const visible = entries.some((e) => e.isIntersecting);
      window.clearTimeout(timer);
      if (visible) {
        timer = window.setTimeout(() => {
          io.disconnect();
          setActive(true);
        }, 1000);
      }
    });
    io.observe(stage);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!active || !host.current) return;
    let cancelled = false;
    const sceneEl = document.querySelector<HTMLElement>('[data-scene]');
    const onScene = (e: Event) => {
      const d = (e as CustomEvent<SceneDetail>).detail;
      const prev = sceneState.current;
      sceneState.current = d;
      const c = control.current;
      if (!c) return;
      c.setProgress(d.progress);
      if (d.key !== prev.key) {
        c.setKey(d.key);
        c.setLcd(d.lcd);
      }
    };
    window.addEventListener('mv:scene', onScene);
    void import('~/lib/phone3d')
      .then(({ createPhone3D }) => {
        if (cancelled || !host.current) return;
        const c = createPhone3D(host.current, {
          onFirstFrame: () => {
            sceneEl?.setAttribute('data-3d', 'on');
            setReady(true);
          },
          onLost: () => {
            sceneEl?.removeAttribute('data-3d');
            setReady(false);
            setActive(false);
          },
        });
        control.current = c;
        const s = sceneState.current;
        c.setProgress(s.progress);
        c.setKey(s.key);
        c.setLcd(s.lcd);
      })
      .catch(() => setActive(false));
    return () => {
      cancelled = true;
      window.removeEventListener('mv:scene', onScene);
      sceneEl?.removeAttribute('data-3d');
      control.current?.dispose();
      control.current = null;
      setReady(false);
    };
  }, [active]);

  useEffect(() => {
    if (!openSpot) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenSpot(null);
    };
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.phone3d__spot')) setOpenSpot(null);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', away);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', away);
    };
  }, [openSpot]);

  if (!active) return null;

  return (
    <div class="phone3d" data-ready={ready ? 'true' : undefined}>
      <div class="phone3d__host" ref={host} />
      {ready && (
        <>
          <ul class="visually-hidden">
            {HOTSPOTS.map((h) => (
              <li key={h.id}>{h.text}</li>
            ))}
          </ul>
          {HOTSPOTS.map((h) => (
            <div class="phone3d__spot" key={h.id} style={`left:${h.x}%;top:${h.y}%`}>
              <button
                type="button"
                class="phone3d__dot"
                aria-expanded={openSpot === h.id}
                aria-label={`About the ${h.label.toLowerCase()}`}
                onClick={() => setOpenSpot(openSpot === h.id ? null : h.id)}
              />
              {openSpot === h.id && (
                <p class="phone3d__pop" role="status">
                  {h.text}
                </p>
              )}
            </div>
          ))}
          <div class="phone3d__controls" role="group" aria-label="Phone view">
            <button
              type="button"
              class="btn btn-secondary btn-small"
              onClick={() => control.current?.rotate(-1)}
            >
              Rotate left
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-small"
              onClick={() => control.current?.rotate(1)}
            >
              Rotate right
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-small"
              onClick={() => control.current?.reset()}
            >
              Reset view
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-small"
              aria-pressed={paused}
              onClick={() => {
                control.current?.setPaused(!paused);
                setPaused(!paused);
              }}
            >
              Pause motion
            </button>
          </div>
        </>
      )}
    </div>
  );
}
