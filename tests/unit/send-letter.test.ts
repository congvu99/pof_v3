import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SEND_TIMEOUT_MS,
  sendLetter,
  WEB3FORMS_ENDPOINT,
  type OutgoingLetter,
} from '../../src/scripts/contact/send-letter';

const LETTER: OutgoingLetter = {
  name: 'An',
  email: 'an@example.com',
  message: 'Xin chào, tôi muốn trao đổi.',
  subject: 'Thư mới',
  fromName: 'An',
  botcheck: false,
};
const KEY = 'test-key';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function stubFetch(impl: (...args: Parameters<typeof fetch>) => Promise<Response>) {
  const mock = vi.fn(impl);
  vi.stubGlobal('fetch', mock);
  return mock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sendLetter', () => {
  it('thành công khi API trả success: true, gửi đúng các trường', async () => {
    const mock = stubFetch(async () => jsonResponse({ success: true, body: { message: 'ok' } }));
    await expect(sendLetter(LETTER, { accessKey: KEY })).resolves.toEqual({ ok: true });

    const [url, init] = mock.mock.calls[0];
    expect(url).toBe(WEB3FORMS_ENDPOINT);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({
      access_key: KEY,
      name: LETTER.name,
      email: LETTER.email,
      message: LETTER.message,
      subject: LETTER.subject,
      from_name: LETTER.fromName,
    });
  });

  it('gửi kèm botcheck khi ô honeypot bị tích', async () => {
    const mock = stubFetch(async () => jsonResponse({ success: true }));
    await sendLetter({ ...LETTER, botcheck: true }, { accessKey: KEY });
    expect(JSON.parse(String(mock.mock.calls[0][1]?.body))).toMatchObject({ botcheck: true });
  });

  it('bị từ chối khi success: false', async () => {
    stubFetch(async () => jsonResponse({ success: false, body: { message: 'bad' } }, 400));
    await expect(sendLetter(LETTER, { accessKey: KEY })).resolves.toEqual({ ok: false, reason: 'rejected' });
  });

  it('bị từ chối khi HTTP 200 nhưng không có success: true', async () => {
    stubFetch(async () => jsonResponse({ message: 'hm' }));
    await expect(sendLetter(LETTER, { accessKey: KEY })).resolves.toEqual({ ok: false, reason: 'rejected' });
  });

  it('bị từ chối khi lỗi máy chủ 500 không phải JSON', async () => {
    stubFetch(async () => new Response('oops', { status: 500 }));
    await expect(sendLetter(LETTER, { accessKey: KEY })).resolves.toEqual({ ok: false, reason: 'rejected' });
  });

  it('lỗi mạng', async () => {
    stubFetch(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(sendLetter(LETTER, { accessKey: KEY })).resolves.toEqual({ ok: false, reason: 'network' });
  });

  it('quá thời gian chờ thì coi là lỗi mạng', async () => {
    const timeout = new AbortController();
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal);
    stubFetch(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('timeout', 'TimeoutError')));
        }),
    );
    const pending = sendLetter(LETTER, { accessKey: KEY });
    timeout.abort();
    await expect(pending).resolves.toEqual({ ok: false, reason: 'network' });
    expect(timeoutSpy).toHaveBeenCalledWith(SEND_TIMEOUT_MS);
    timeoutSpy.mockRestore();
  });

  it('thiếu key thì không gọi fetch', async () => {
    const mock = stubFetch(async () => jsonResponse({ success: true }));
    await expect(sendLetter(LETTER, { accessKey: undefined })).resolves.toEqual({
      ok: false,
      reason: 'not-configured',
    });
    await expect(sendLetter(LETTER, { accessKey: '  ' })).resolves.toEqual({ ok: false, reason: 'not-configured' });
    expect(mock).not.toHaveBeenCalled();
  });
});
