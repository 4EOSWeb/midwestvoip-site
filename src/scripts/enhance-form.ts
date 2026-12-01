import type { Errors } from '~/lib/validation';

interface ActionError {
  message?: string;
  fields?: Record<string, string[] | undefined>;
}

export interface EnhanceOptions {
  validate: (values: Record<string, string>) => Errors;
  call: (
    data: FormData,
  ) => Promise<{ data?: { ref: string } | undefined; error?: ActionError | undefined }>;
  /** Extra form-level check; return a message to block the submit. */
  precheck?: (data: FormData) => string | undefined;
  onSuccess: (ref: string) => void | Promise<void>;
  /** Milliseconds to wait after the page loaded, so fast autofill is not mistaken for a bot. */
  minElapsed?: number;
}

const loadedAt = performance.now();

function valuesOf(data: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of data.entries()) if (typeof v === 'string' && !(k in out)) out[k] = v;
  return out;
}

function cloneTemplate(id: string): DocumentFragment | null {
  const tpl = document.getElementById(id) as HTMLTemplateElement | null;
  return tpl ? (tpl.content.cloneNode(true) as DocumentFragment) : null;
}

function control(form: HTMLFormElement, name: string): HTMLElement | null {
  return form.querySelector<HTMLElement>(`#f-${name}`);
}

function clearErrors(form: HTMLFormElement): void {
  form.querySelectorAll('[data-js-error]').forEach((el) => el.remove());
  form.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
    el.removeAttribute('aria-invalid');
    const described = (el.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter((id) => id && !id.endsWith('-error'));
    if (described.length) el.setAttribute('aria-describedby', described.join(' '));
    else el.removeAttribute('aria-describedby');
  });
  form.querySelector('[data-summary-slot]')?.replaceChildren();
  form.querySelector('[data-form-status]')?.replaceChildren();
}

function showFieldError(form: HTMLFormElement, name: string, message: string): void {
  const el = control(form, name);
  if (!el) return;
  const id = `f-${name}-error`;
  const p = document.createElement('p');
  p.className = 'field-error';
  p.id = id;
  p.setAttribute('data-js-error', '');
  const icon = cloneTemplate('field-error-icon');
  if (icon) p.append(icon);
  const span = document.createElement('span');
  span.textContent = message;
  p.append(span);
  (el.closest('.field') ?? el.parentElement)?.append(p);
  el.setAttribute('aria-invalid', 'true');
  el.setAttribute(
    'aria-describedby',
    [el.getAttribute('aria-describedby'), id].filter(Boolean).join(' '),
  );
}

function showSummary(form: HTMLFormElement, errors: Errors): void {
  const slot = form.querySelector('[data-summary-slot]');
  if (!slot) return;
  const entries = Object.entries(errors);
  const box = document.createElement('div');
  box.className = 'error-summary';
  box.id = 'error-summary';
  box.tabIndex = -1;
  box.setAttribute('role', 'alert');
  const h = document.createElement('h2');
  h.className = 'error-summary__title';
  const n = entries.length;
  h.textContent = `Please fix ${n} ${n === 1 ? 'thing' : 'things'} before sending:`;
  box.append(h);
  const ul = document.createElement('ul');
  for (const [name, message] of entries) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#f-${name}`;
    a.textContent = message;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const el = control(form, name);
      el?.focus();
      el?.scrollIntoView({ block: 'center' });
    });
    li.append(a);
    ul.append(li);
  }
  box.append(ul);
  slot.replaceChildren(box);
  box.focus();
}

function showStatus(form: HTMLFormElement, message: string): void {
  const slot = form.querySelector('[data-form-status]');
  if (!slot) return;
  const box = document.createElement('div');
  box.className = 'error-summary';
  box.tabIndex = -1;
  box.setAttribute('role', 'alert');
  box.textContent = message;
  slot.replaceChildren(box);
  box.focus();
}

export function enhanceForm(form: HTMLFormElement, opts: EnhanceOptions): void {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const idleLabel = button?.textContent ?? '';

  form.addEventListener('input', (e) => {
    const t = e.target as HTMLElement;
    if (t.getAttribute?.('aria-invalid') !== 'true') return;
    t.removeAttribute('aria-invalid');
    document.getElementById(`${t.id}-error`)?.remove();
  });

  const counter = form.querySelector<HTMLElement>('[data-counter-for]');
  if (counter) {
    const area = form.querySelector<HTMLTextAreaElement>(`#f-${counter.dataset.counterFor}`);
    const max = Number(counter.dataset.max ?? 0);
    const update = () => {
      if (area)
        counter.textContent = `${area.value.length.toLocaleString('en-US')} of ${max.toLocaleString('en-US')} characters`;
    };
    area?.addEventListener('input', update);
    update();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors(form);
    const data = new FormData(form);
    const errors = opts.validate(valuesOf(data));
    if (Object.keys(errors).length > 0) {
      for (const [name, message] of Object.entries(errors)) showFieldError(form, name, message);
      showSummary(form, errors);
      return;
    }
    const blocked = opts.precheck?.(data);
    if (blocked) {
      showStatus(form, blocked);
      return;
    }
    if (button) {
      button.disabled = true;
      button.textContent = 'Sending';
    }
    const wait = (opts.minElapsed ?? 3500) - (performance.now() - loadedAt);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      const { data: ok, error } = await opts.call(data);
      if (error || !ok) {
        const fields = Object.entries(error?.fields ?? {});
        if (fields.length > 0) {
          const mapped: Errors = {};
          for (const [name, msgs] of fields) if (msgs?.[0]) mapped[name] = msgs[0];
          for (const [name, message] of Object.entries(mapped)) showFieldError(form, name, message);
          showSummary(form, mapped);
        } else {
          showStatus(form, error?.message ?? 'We could not send your request. Please try again.');
        }
        return;
      }
      await opts.onSuccess(ok.ref);
    } catch {
      showStatus(form, 'We could not reach the server. Check your connection and try again.');
    } finally {
      if (button && document.contains(button)) {
        button.disabled = false;
        button.textContent = idleLabel;
      }
    }
  });
}
