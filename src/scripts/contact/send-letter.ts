/*
 * Gửi thư qua Web3Forms từ trình duyệt (site tĩnh, không có backend).
 * Nguồn (đọc ngày 2026-11-30):
 * - API: https://docs.web3forms.com/getting-started/api-reference — POST JSON, `access_key` bắt buộc,
 *   thành công là HTTP 200 kèm `success: true`; lỗi có thể là 400/429 (`success: false`) hoặc 500 (không có `success`).
 * - Honeypot: https://docs.web3forms.com/getting-started/customizations/spam-protection/spam-protection — checkbox
 *   tên `botcheck`; người thật không tích nên trường này không được gửi.
 * - Key được thiết kế để nằm ở client, và Web3Forms cho phép CORS từ mọi site.
 */
import type { LetterFields } from './letter-validation';

export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
/** Quá thời gian này thì coi như lỗi mạng, để chuỗi hiệu ứng không chờ mãi. */
export const SEND_TIMEOUT_MS = 15_000;

export interface OutgoingLetter extends LetterFields {
  subject: string;
  /** Tên người gửi hiện trong hộp thư nhận. */
  fromName: string;
  /** Ô honeypot đã bị tích (chỉ bot mới tích). */
  botcheck: boolean;
}

export type SendFailureReason = 'network' | 'rejected' | 'not-configured';
export type SendResult = { ok: true } | { ok: false; reason: SendFailureReason };

export interface SendOptions {
  accessKey: string | undefined;
  signal?: AbortSignal;
}

function buildPayload(letter: OutgoingLetter, accessKey: string): Record<string, string | boolean> {
  const payload: Record<string, string | boolean> = {
    access_key: accessKey,
    name: letter.name,
    email: letter.email,
    message: letter.message,
    subject: letter.subject,
    from_name: letter.fromName,
  };
  // Giống form HTML: checkbox không tích thì không gửi trường này.
  if (letter.botcheck) payload.botcheck = true;
  return payload;
}

async function isAccepted(response: Response): Promise<boolean> {
  if (!response.ok) return false;
  try {
    const body: unknown = await response.json();
    return typeof body === 'object' && body !== null && (body as { success?: unknown }).success === true;
  } catch {
    // Body không phải JSON: không xác nhận được là đã gửi.
    return false;
  }
}

/** Gửi một lá thư. Không bao giờ ném lỗi; mọi thất bại trả về `{ ok: false, reason }`. */
export async function sendLetter(letter: OutgoingLetter, options: SendOptions): Promise<SendResult> {
  const accessKey = options.accessKey?.trim();
  if (!accessKey) return { ok: false, reason: 'not-configured' };

  const timeout = AbortSignal.timeout(SEND_TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  let response: Response;
  try {
    response = await fetch(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(buildPayload(letter, accessKey)),
      signal,
    });
  } catch {
    return { ok: false, reason: 'network' };
  }
  return (await isAccepted(response)) ? { ok: true } : { ok: false, reason: 'rejected' };
}
