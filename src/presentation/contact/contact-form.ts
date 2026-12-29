import type { SendMessage } from '@/application/send-message';
import type { MessageField } from '@/domain/message';
import { isValidField } from '@/domain/message';
import { find } from '@/presentation/dom';

type Control = HTMLInputElement | HTMLTextAreaElement;

const FIELDS: readonly MessageField[] = ['name', 'email', 'body'];

/** Avisa de los errores junto a cada campo y entrega el mensaje cuando está completo. */
export function enhanceContactForm(form: HTMLFormElement, send: SendMessage): void {
  const status = find<HTMLElement>(form, '[role="status"]');
  const button = find<HTMLButtonElement>(form, 'button[type="submit"]');
  const controls = FIELDS.map((field) => ({
    field,
    control: find<Control>(form, `[name="${field}"]`),
    error: find<HTMLElement>(form, `#${field}-error`),
  }));

  const check = ({ field, control, error }: (typeof controls)[number]): boolean => {
    const valid = isValidField(field, control.value);
    error.textContent = valid ? '' : (error.dataset['message'] ?? '');
    if (valid) control.removeAttribute('aria-invalid');
    else control.setAttribute('aria-invalid', 'true');
    return valid;
  };

  form.noValidate = true;
  for (const item of controls) {
    // Un campo vacío no molesta hasta que se intenta enviar; uno con error se revisa al corregirlo
    item.control.addEventListener('blur', () => item.control.value && check(item));
    item.control.addEventListener('input', () => item.control.ariaInvalid && check(item));
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const [firstInvalid] = controls.filter((item) => !check(item));
    if (firstInvalid) {
      firstInvalid.control.focus();
      return;
    }
    const [name, email, body] = controls.map(({ control }) => control.value);
    button.disabled = true;
    try {
      await send({ name: name ?? '', email: email ?? '', body: body ?? '' });
      status.textContent = form.dataset['success'] ?? '';
    } catch {
      status.textContent = form.dataset['failure'] ?? '';
    } finally {
      button.disabled = false;
    }
  });
}
