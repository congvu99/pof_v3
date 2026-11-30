/*
 * Điều phối trang liên hệ: validate → chạy chuỗi đóng thư song song với request → bay đi và cảm ơn,
 * hoặc chạy ngược và báo lỗi. Chỉ hiển thị chuỗi cố định; không log dữ liệu form.
 */
import { PUBLIC_WEB3FORMS_KEY } from 'astro:env/client';
import { SealAnimation, type EnvelopeParts } from './letter-animation';
import {
  normalizeLetter,
  validateLetter,
  type FieldError,
  type LetterErrorCode,
  type LetterField,
  type LetterFields,
} from './letter-validation';
import { sendLetter } from './send-letter';
import { startSeaRipple } from './sea-ripple';

interface PageMessages {
  errors: Record<LetterErrorCode, string>;
  formInvalid: string;
  sending: string;
  sendFailed: string;
  thanksTitle: string;
  thanksKicker: string;
  subject: string;
}

const FIELDS: readonly LetterField[] = ['name', 'email', 'message'];
const NAME_TOKEN = '{name}';
const OPEN_CLASS = 'is-open';
const REVEALED_CLASS = 'is-revealed';

function required<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`contact page: missing ${selector}`);
  return el;
}

/** Đánh số thứ tự các con trực tiếp để CSS hiện nối nhau (cùng cách với ScrollReveal). */
function indexChildren(parent: HTMLElement): void {
  Array.from(parent.children).forEach((child, i) => (child as HTMLElement).style.setProperty('--reveal-i', String(i)));
}

/** Gỡ class rồi gắn lại ở khung hình sau, để transition CSS chạy lại từ đầu. */
function replayClass(el: HTMLElement, className: string): void {
  el.classList.remove(className);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add(className)));
}

function setupContactPage(stage: HTMLElement): void {
  const messages = JSON.parse(stage.dataset.messages ?? '{}') as PageMessages;
  const letterWrap = required<HTMLElement>(stage, '[data-letter-wrap]');
  const form = required<HTMLFormElement>(stage, '[data-letter]');
  const submit = required<HTMLButtonElement>(form, '[data-letter-submit]');
  const honeypot = required<HTMLInputElement>(form, '[data-honeypot]');
  const sendError = required<HTMLElement>(form, '[data-send-error]');
  const status = required<HTMLElement>(stage, '[data-contact-status]');
  const thanks = required<HTMLElement>(stage, '[data-thanks]');
  const thanksTitle = required<HTMLElement>(thanks, '[data-thanks-title]');
  const envelope: EnvelopeParts = {
    back: required(stage, '[data-envelope-back]'),
    front: required(stage, '[data-envelope-front]'),
    flapOpen: required(stage, '[data-envelope-flap-open]'),
    flapClosed: required(stage, '[data-envelope-flap-closed]'),
    seal: required(stage, '[data-envelope-seal]'),
    trail: required(stage, '[data-envelope-trail]'),
  };
  const input = (field: LetterField) => form.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement;
  let busy = false;

  const readFields = (): LetterFields => ({
    name: input('name').value,
    email: input('email').value,
    message: input('message').value,
  });

  const clearFieldErrors = (): void => {
    FIELDS.forEach((field) => {
      const el = input(field);
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
      required<HTMLElement>(form, `[data-error-for="${field}"]`).hidden = true;
    });
  };

  const showFieldErrors = (errors: FieldError[]): void => {
    errors.forEach(({ field, code }) => {
      const el = input(field);
      const errorText = required<HTMLElement>(form, `[data-error-for="${field}"]`);
      errorText.textContent = messages.errors[code];
      errorText.hidden = false;
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', errorText.id);
    });
    input(errors[0].field).focus();
  };

  const setBusy = (value: boolean): void => {
    busy = value;
    submit.disabled = value;
    form.setAttribute('aria-busy', String(value));
  };

  const showThanks = (name: string): void => {
    letterWrap.hidden = true;
    thanksTitle.textContent = messages.thanksTitle.split(NAME_TOKEN).join(name);
    thanks.hidden = false;
    indexChildren(thanks);
    replayClass(thanks, REVEALED_CLASS);
    // Thẻ cảm ơn đã có dòng kicker giống hệt: chỉ để trình đọc màn hình thông báo, không hiện lặp.
    status.classList.add('is-quiet');
    status.textContent = messages.thanksKicker;
    thanks.scrollIntoView({ block: 'center', behavior: 'instant' });
    thanksTitle.focus({ preventScroll: true });
  };

  const resetLetter = (): void => {
    thanks.hidden = true;
    thanks.classList.remove(REVEALED_CLASS);
    form.reset();
    clearFieldErrors();
    sendError.hidden = true;
    status.textContent = '';
    status.classList.remove('is-quiet');
    letterWrap.hidden = false;
    replayClass(letterWrap, OPEN_CLASS);
    input('name').focus({ preventScroll: true });
    letterWrap.scrollIntoView({ block: 'start', behavior: 'instant' });
  };

  const send = async (fields: LetterFields): Promise<void> => {
    const sending = sendLetter(
      { ...fields, subject: messages.subject, fromName: fields.name, botcheck: honeypot.checked },
      { accessKey: PUBLIC_WEB3FORMS_KEY },
    );
    stage.classList.add('is-sending');
    // Lá thư sắp bị ẩn: chuyển focus sang dòng trạng thái để bàn phím, trình đọc màn hình không rơi về body.
    status.textContent = messages.sending;
    status.focus({ preventScroll: true });
    let animation: SealAnimation | undefined;
    try {
      animation = new SealAnimation(letterWrap, form, envelope);
      await animation.seal();
      const result = await animation.waitFor(sending);
      if (result.ok) {
        await animation.flyAway();
        animation.dispose();
        showThanks(fields.name);
        return;
      }
      await animation.reverse();
    } catch {
      // Hiệu ứng lỗi giữa chừng (trình duyệt thiếu API): kết quả vẫn lấy từ request thật, không suy ra từ hiệu ứng,
      // để không báo thất bại khi thư đã đi (người dùng gửi lại sẽ thành thư trùng).
      animation?.dispose();
      if ((await sending).ok) {
        showThanks(fields.name);
        return;
      }
    }
    sendError.hidden = false;
    status.textContent = messages.sendFailed;
    // Mở khoá trước khi focus: nút đang disabled thì không nhận focus.
    setBusy(false);
    submit.focus();
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (busy) return;
    clearFieldErrors();
    const errors = validateLetter(readFields());
    if (errors.length > 0) {
      status.textContent = messages.formInvalid;
      showFieldErrors(errors);
      return;
    }
    sendError.hidden = true;
    status.textContent = '';
    setBusy(true);
    void send(normalizeLetter(readFields())).finally(() => {
      setBusy(false);
      stage.classList.remove('is-sending');
    });
  });

  required<HTMLButtonElement>(thanks, '[data-write-another]').addEventListener('click', resetLetter);

  indexChildren(form);
  replayClass(letterWrap, OPEN_CLASS);
}

const stage = document.querySelector<HTMLElement>('[data-contact-stage]');
if (stage) setupContactPage(stage);

const seaCanvas = document.querySelector<HTMLCanvasElement>('[data-sea-canvas]');
if (seaCanvas?.dataset.poster) void startSeaRipple(seaCanvas, seaCanvas.dataset.poster);
