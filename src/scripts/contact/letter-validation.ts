/** Giới hạn độ dài các ô của lá thư. `maxlength` trên form dùng cùng các hằng này. */
export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;
export const MESSAGE_MIN_LENGTH = 10;
export const MESSAGE_MAX_LENGTH = 5000;

/** Định dạng email tối thiểu: có phần tên, `@` và tên miền có dấu chấm. Kiểm kỹ hơn để máy chủ mail lo. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LetterField = 'name' | 'email' | 'message';

export type LetterErrorCode =
  'name-required' | 'name-too-long' | 'email-invalid' | 'message-too-short' | 'message-too-long';

export interface LetterFields {
  name: string;
  email: string;
  message: string;
}

export interface FieldError {
  field: LetterField;
  code: LetterErrorCode;
}

/** Bỏ khoảng trắng đầu cuối của mọi ô, dùng cả khi validate lẫn khi gửi. */
export function normalizeLetter(fields: LetterFields): LetterFields {
  return { name: fields.name.trim(), email: fields.email.trim(), message: fields.message.trim() };
}

/** Kiểm lá thư, trả lỗi theo thứ tự ô trên form (tên, email, nội dung); mảng rỗng là hợp lệ. */
export function validateLetter(fields: LetterFields): FieldError[] {
  const { name, email, message } = normalizeLetter(fields);
  const errors: FieldError[] = [];

  if (name.length === 0) errors.push({ field: 'name', code: 'name-required' });
  else if (name.length > NAME_MAX_LENGTH) errors.push({ field: 'name', code: 'name-too-long' });

  if (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email)) {
    errors.push({ field: 'email', code: 'email-invalid' });
  }

  if (message.length < MESSAGE_MIN_LENGTH) errors.push({ field: 'message', code: 'message-too-short' });
  else if (message.length > MESSAGE_MAX_LENGTH) errors.push({ field: 'message', code: 'message-too-long' });

  return errors;
}
