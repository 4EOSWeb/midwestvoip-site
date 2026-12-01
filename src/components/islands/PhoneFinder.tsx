import { track } from '~/lib/analytics';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import AddToQuote from '~/components/islands/AddToQuote';
import { Thumb, priceText } from '~/components/islands/shared';
import { loadCatalog, loadFinderProducts, lookupKey } from '~/lib/catalog-client';
import {
  answersToParams,
  closestMessage,
  paramsToAnswers,
  recommend,
  roleTitle,
  stepFor,
  type FinderAnswers,
  type FinderProduct,
  type FinderStep,
  type Must,
  type ParsedAnswers,
  type Where,
} from '~/lib/finder';
import type { LookupItem } from '~/lib/lookup';
import { addToQuote, announcement, hydrateStores, setFinderAnswers } from '~/lib/stores';

interface RoleOption {
  id: string;
  label: string;
  description: string;
}

interface Props {
  roles: RoleOption[];
  phone: { display: string; e164: string };
}

const LINES: { value: 1 | 6 | 16 | 17; label: string }[] = [
  { value: 1, label: 'Just their own line' },
  { value: 6, label: 'A few, 2 to 6' },
  { value: 16, label: 'A team, 7 to 16' },
  { value: 17, label: 'Everyone, 17 or more' },
];

const WHERE: { value: Where; label: string }[] = [
  { value: 'desk', label: 'At a desk' },
  { value: 'walking', label: 'Walking around the building' },
  { value: 'table', label: 'Around a conference table' },
];

const MUSTS: Must[] = ['bt', 'usb', 'wifi', 'color', 'touch', 'video', 'gigabit'];
const MUST_LABEL: Record<Must, string> = {
  bt: 'Bluetooth headset',
  usb: 'USB headset',
  wifi: 'Wi-Fi instead of a network cable',
  color: 'Color screen',
  touch: 'Touchscreen',
  video: 'Video calls',
  gigabit: 'A computer that plugs in through the phone',
};

const POE: { value: 'yes' | 'no' | 'unsure'; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'unsure', label: 'Not sure' },
];

const SYSTEMS: { value: 'midwest' | 'teams' | 'other' | 'unsure'; label: string }[] = [
  { value: 'midwest', label: 'Midwest VoIP phone system' },
  { value: 'teams', label: 'Microsoft Teams' },
  { value: 'other', label: 'Something else' },
  { value: 'unsure', label: 'Not sure' },
];

const ORDER: FinderStep[] = ['role', 'lines', 'where', 'must', 'extras', 'result'];

const isInferred = (role: string | undefined) => role === 'mobile' || role === 'conference';

function stepsFor(role: string | undefined): FinderStep[] {
  return ORDER.filter((s) => s !== 'where' || !isInferred(role));
}

function questionNumber(
  step: FinderStep,
  role: string | undefined,
): { n: number; total: number } | null {
  const q: FinderStep[] = stepsFor(role).filter((s) => s !== 'extras' && s !== 'result');
  const i = q.indexOf(step);
  return i === -1 ? null : { n: i + 1, total: q.length };
}

const HEADINGS: Partial<Record<FinderStep, string>> = {
  role: 'Who will use this phone?',
  lines: 'How many coworkers or lines do they need to watch?',
  where: 'Where do they take calls?',
  must: "Anything they can't do without?",
  extras: 'Two quick extras',
};

export default function PhoneFinder({ roles, phone }: Props) {
  const [answers, setAnswers] = useState<ParsedAnswers>({ done: false });
  const [step, setStep] = useState<FinderStep>('intro');
  const [error, setError] = useState('');
  const [products, setProducts] = useState<FinderProduct[]>();
  const [catalog, setCatalog] = useState<Record<string, LookupItem>>();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const direction = useRef<'forward' | 'back'>('forward');

  useEffect(() => {
    hydrateStores();
    const parsed = paramsToAnswers(location.search);
    if (parsed.role) {
      setAnswers(parsed);
      setStep(stepFor(parsed));
    }
    loadFinderProducts().then(setProducts, () => undefined);
    loadCatalog().then(setCatalog, () => undefined);
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    const q = answersToParams({
      ...answers,
      ...(step === 'intro' ? { role: undefined, lines: undefined, where: undefined } : {}),
    } as Parameters<typeof answersToParams>[0]);
    const qs = step === 'intro' ? '' : `?${q.toString()}`;
    history.replaceState(null, '', `${location.pathname}${qs}`);
  }, [answers, step]);

  useEffect(() => {
    if (!moved.current) return;
    headingRef.current?.focus({ preventScroll: false });
    const num = questionNumber(step, answers.role);
    const text = HEADINGS[step];
    if (num && text) announcement.set(`Question ${num.n} of ${num.total}. ${text}`);
    else if (step === 'extras') announcement.set(`${HEADINGS.extras}. Optional.`);
  }, [step]);

  const go = (next: FinderStep, dir: 'forward' | 'back' = 'forward') => {
    moved.current = true;
    direction.current = dir;
    setError('');
    setStep(next);
  };

  const update = (patch: Partial<ParsedAnswers>) => setAnswers((a) => ({ ...a, ...patch }));

  const order = stepsFor(answers.role);
  const onNext = () => {
    if (step === 'role' && !answers.role) return setError('Pick who will use this phone.');
    if (step === 'lines' && !answers.lines)
      return setError('Pick how many lines they need to watch.');
    if (step === 'where' && !answers.where) return setError('Pick where they take calls.');
    const next = order[order.indexOf(step) + 1];
    if (step === 'must' && answers.must === undefined) update({ must: [] });
    if (step === 'extras') {
      update({ done: true });
      track('finder_completed', { role: answers.role ?? 'unknown' });
    }
    go(next ?? 'result');
  };
  const onBack = () => {
    const prev = order[order.indexOf(step) - 1];
    go(prev ?? 'intro', 'back');
  };
  const restart = (keepRole = false) => {
    setAnswers(keepRole && answers.role ? { role: answers.role, done: false } : { done: false });
    go(keepRole ? 'lines' : 'intro', 'back');
  };

  const complete: FinderAnswers | undefined =
    answers.role && answers.lines
      ? {
          role: answers.role,
          lines: answers.lines,
          where: answers.where,
          must: answers.must ?? [],
          poe: answers.poe,
          system: answers.system,
        }
      : undefined;

  const result = useMemo(
    () => (step === 'result' && products && complete ? recommend(products, complete) : undefined),
    [step, products, answers],
  );

  useEffect(() => {
    if (step !== 'result' || !complete) return;
    setFinderAnswers(Object.fromEntries(answersToParams({ ...complete, done: true }).entries()));
  }, [step]);

  if (step === 'intro') {
    return (
      <div class="finder finder-step" data-dir={direction.current}>
        <button type="button" class="btn btn-primary" onClick={() => go('role')}>
          Start
        </button>
        <noscript />
      </div>
    );
  }

  if (step === 'result') {
    return (
      <div class="finder finder-step" data-dir={direction.current}>
        <FinderResult
          answers={answers}
          result={result}
          catalog={catalog}
          headingRef={headingRef}
          phone={phone}
          onRestart={() => restart(false)}
          onAnotherRole={() => {
            setAnswers({ done: false });
            go('role', 'back');
          }}
          onBack={onBack}
        />
      </div>
    );
  }

  const num = questionNumber(step, answers.role);
  const heading = HEADINGS[step] ?? '';
  const errorId = 'finder-error';

  return (
    <form
      class="finder finder-step"
      data-dir={direction.current}
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
      noValidate
    >
      <p class="finder-progress">{num ? `Question ${num.n} of ${num.total}` : 'Optional'}</p>
      <fieldset class="finder-fieldset" aria-describedby={error ? errorId : undefined}>
        <legend>
          <h2 class="finder-heading" tabIndex={-1} ref={headingRef}>
            {heading}
          </h2>
        </legend>

        {step === 'role' && (
          <div class="choice-grid" data-cols="2">
            {roles.map((r) => (
              <Choice
                key={r.id}
                type="radio"
                name="role"
                value={r.id}
                label={r.label}
                hint={r.description}
                checked={answers.role === r.id}
                onChange={() => update({ role: r.id as FinderAnswers['role'], where: undefined })}
              />
            ))}
          </div>
        )}

        {step === 'lines' && (
          <div class="choice-grid">
            {LINES.map((o) => (
              <Choice
                key={o.value}
                type="radio"
                name="lines"
                value={String(o.value)}
                label={o.label}
                checked={answers.lines === o.value}
                onChange={() => update({ lines: o.value })}
              />
            ))}
          </div>
        )}

        {step === 'where' && (
          <div class="choice-grid">
            {WHERE.map((o) => (
              <Choice
                key={o.value}
                type="radio"
                name="where"
                value={o.value}
                label={o.label}
                checked={answers.where === o.value}
                onChange={() => update({ where: o.value })}
              />
            ))}
          </div>
        )}

        {step === 'must' && (
          <>
            <p class="finder-note">Pick any that apply, or skip this one.</p>
            <div class="choice-grid" data-cols="2">
              {MUSTS.map((m) => (
                <Choice
                  key={m}
                  type="checkbox"
                  name="must"
                  value={m}
                  label={MUST_LABEL[m]}
                  checked={(answers.must ?? []).includes(m)}
                  onChange={(on) => {
                    const cur = new Set(answers.must ?? []);
                    if (on) cur.add(m);
                    else cur.delete(m);
                    update({ must: MUSTS.filter((x) => cur.has(x)) });
                  }}
                />
              ))}
            </div>
          </>
        )}

        {step === 'extras' && (
          <div class="finder-extras">
            <fieldset class="finder-subset">
              <legend>Do your network switches power phones (PoE)?</legend>
              <div class="choice-grid" data-cols="3">
                {POE.map((o) => (
                  <Choice
                    key={o.value}
                    type="radio"
                    name="poe"
                    value={o.value}
                    label={o.label}
                    checked={answers.poe === o.value}
                    onChange={() => update({ poe: o.value })}
                  />
                ))}
              </div>
            </fieldset>
            <fieldset class="finder-subset">
              <legend>Which phone system will they use?</legend>
              <div class="choice-grid" data-cols="2">
                {SYSTEMS.map((o) => (
                  <Choice
                    key={o.value}
                    type="radio"
                    name="system"
                    value={o.value}
                    label={o.label}
                    checked={answers.system === o.value}
                    onChange={() => update({ system: o.value })}
                  />
                ))}
              </div>
            </fieldset>
          </div>
        )}
      </fieldset>

      {error && (
        <p class="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}

      <div class="finder-actions">
        <button type="button" class="btn btn-secondary" onClick={onBack}>
          Back
        </button>
        {step === 'must' && (
          <button
            type="button"
            class="btn btn-text"
            onClick={() => {
              update({ must: [] });
              go('extras');
            }}
          >
            Skip
          </button>
        )}
        {step === 'extras' && (
          <button
            type="button"
            class="btn btn-text"
            onClick={() => {
              update({ done: true });
              go('result');
            }}
          >
            Skip
          </button>
        )}
        <button type="submit" class="btn btn-primary">
          {step === 'extras' ? 'Show my phone' : 'Next'}
        </button>
      </div>
    </form>
  );
}

interface ChoiceProps {
  type: 'radio' | 'checkbox';
  name: string;
  value: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}

function Choice({ type, name, value, label, hint, checked, onChange }: ChoiceProps) {
  return (
    <label class="choice">
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)}
      />
      <span class="choice__body">
        <span class="choice__label">{label}</span>
        {hint && <span class="choice__hint">{hint}</span>}
      </span>
      <span class="choice__mark" aria-hidden="true">
        <span class="led" data-state={checked ? 'ok' : 'off'} />
      </span>
    </label>
  );
}

interface ResultProps {
  answers: ParsedAnswers;
  result: ReturnType<typeof recommend> | undefined;
  catalog: Record<string, LookupItem> | undefined;
  headingRef: { current: HTMLHeadingElement | null };
  phone: { display: string; e164: string };
  onRestart: () => void;
  onAnotherRole: () => void;
  onBack: () => void;
}

function FinderResult({
  answers,
  result,
  catalog,
  headingRef,
  phone,
  onRestart,
  onAnotherRole,
  onBack,
}: ResultProps) {
  const role = answers.role;
  const title = role ? roleTitle[role] : 'phone';
  const [added, setAdded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    headingRef.current?.focus();
  }, [result?.top?.product.id]);

  if (!result || !catalog) {
    return (
      <div class="finder-result" aria-busy="true">
        <h2 class="finder-heading" tabIndex={-1} ref={headingRef}>
          Finding your phone
        </h2>
        <p class="finder-note">One moment.</p>
      </div>
    );
  }

  if (result.kind === 'none' || !result.top) {
    return (
      <div class="finder-result">
        <h2 class="finder-heading" tabIndex={-1} ref={headingRef}>
          We'd like to talk this one through
        </h2>
        <p class="finder-note">
          We don't list a phone for this one on the site yet. Tell us what you need and we'll
          recommend one, or call <a href={`tel:${phone.e164}`}>{phone.display}</a>.
        </p>
        <div class="finder-actions">
          <a class="btn btn-primary" href="/contact">
            Ask us about this
          </a>
          <button type="button" class="btn btn-secondary" onClick={onBack}>
            Back
          </button>
          <button type="button" class="btn btn-text" onClick={onRestart}>
            Start over
          </button>
        </div>
      </div>
    );
  }

  const top = result.top;
  const item = catalog[top.product.id];
  const runner = result.runnerUp;
  const runnerItem = runner ? catalog[runner.product.id] : undefined;
  const compareHref = runner ? `/compare?ids=${top.product.id},${runner.product.id}` : undefined;
  const askHref = `/contact?topic=phones-only&product=${encodeURIComponent(top.product.id)}`;

  return (
    <div class="finder-result">
      <p class="finder-progress">Your answer</p>
      <h2 class="finder-heading" tabIndex={-1} ref={headingRef}>
        {`Our pick for your ${title}`}
      </h2>

      {result.kind === 'closest' && <p class="finder-callout">{closestMessage(top)}</p>}

      <article class="finder-pick" aria-label={item?.name ?? top.product.name}>
        <div class="finder-pick__media">
          <Thumb item={item} size={160} />
        </div>
        <div class="finder-pick__body">
          <h3 class="finder-pick__name">
            <a href={item?.href ?? '/products/ip-phones'}>{item?.name ?? top.product.name}</a>
          </h3>
          <ul class="reason-list">
            {top.reasons.map((r) => (
              <li key={r}>
                <span class="led" data-state="ok" aria-hidden="true" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
          <p class="finder-pick__price">{priceText(item)}</p>
          <div class="finder-pick__actions">
            <AddToQuote
              id={top.product.id}
              name={item?.name ?? top.product.name}
              variant="primary"
            />
            {compareHref && runner && (
              <a class="btn btn-secondary" href={compareHref}>
                {`Compare with ${runnerItem?.name ?? runner.product.name}`}
              </a>
            )}
            <a class="btn btn-text" href={askHref}>
              Ask us about this
            </a>
          </div>
        </div>
      </article>

      {result.notes.length > 0 && (
        <ul class="finder-notes">
          {result.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}

      {runner && (
        <section class="finder-also" aria-labelledby="finder-also-title">
          <h3 id="finder-also-title" class="finder-sub">
            Also good
          </h3>
          <p>
            <a href={runnerItem?.href ?? '/products/ip-phones'}>
              {runnerItem?.name ?? runner.product.name}
            </a>
            {`: ${runner.reasons[0] ?? runner.product.bestFor}.`}
          </p>
        </section>
      )}

      {(result.advice.suggestions.length > 0 || result.advice.notes.length > 0) && (
        <section class="finder-need" aria-labelledby="finder-need-title">
          <h3 id="finder-need-title" class="finder-sub">
            You'll also need
          </h3>
          <ul class="need-list">
            {result.advice.suggestions.map((s) => {
              const acc = catalog[lookupKey('accessory', s.accessoryId)];
              const name = acc?.name ?? s.accessoryId;
              const done = added[s.accessoryId];
              return (
                <li key={s.accessoryId} class="need-list__item">
                  <Thumb item={acc} size={48} />
                  <span class="need-list__text">
                    <strong>{s.qty > 1 ? `${name}, ${s.qty}` : name}</strong>
                    <span>{s.reason}</span>
                  </span>
                  <button
                    type="button"
                    class="btn btn-secondary btn-small"
                    data-added={done ? 'true' : undefined}
                    onClick={() => {
                      addToQuote(s.accessoryId, 'accessory', name, s.qty, 'finder');
                      setAdded((a) => ({ ...a, [s.accessoryId]: true }));
                    }}
                  >
                    {done ? 'Added' : 'Add'}
                    <span class="visually-hidden"> {name} to quote</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {result.advice.notes.map((n) => (
            <p key={n} class="finder-note">
              {n}
            </p>
          ))}
        </section>
      )}

      <div class="finder-actions finder-actions--end">
        <button type="button" class="btn btn-secondary" onClick={onBack}>
          Back
        </button>
        <button type="button" class="btn btn-text" onClick={onRestart}>
          Start over
        </button>
        <button type="button" class="btn btn-text" onClick={onAnotherRole}>
          Pick a phone for another role
        </button>
      </div>
    </div>
  );
}
