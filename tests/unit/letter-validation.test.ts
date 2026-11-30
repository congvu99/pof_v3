import { describe, expect, it } from 'vitest';
import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
  NAME_MAX_LENGTH,
  validateLetter,
  type LetterFields,
} from '../../src/scripts/contact/letter-validation';

const VALID: LetterFields = { name: 'An', email: 'an@example.com', message: 'Xin chào, tôi muốn trao đổi.' };
const codes = (fields: Partial<LetterFields>) => validateLetter({ ...VALID, ...fields }).map((e) => e.code);

describe('validateLetter', () => {
  it('lá thư hợp lệ không có lỗi', () => {
    expect(validateLetter(VALID)).toEqual([]);
  });

  it('tên rỗng hoặc chỉ có khoảng trắng là thiếu tên', () => {
    expect(codes({ name: '' })).toEqual(['name-required']);
    expect(codes({ name: '   ' })).toEqual(['name-required']);
  });

  it('tên dài quá giới hạn', () => {
    expect(codes({ name: 'a'.repeat(NAME_MAX_LENGTH) })).toEqual([]);
    expect(codes({ name: 'a'.repeat(NAME_MAX_LENGTH + 1) })).toEqual(['name-too-long']);
  });

  it.each(['', 'an', 'an@', 'an@example', 'a n@example.com', '@example.com'])('email sai: "%s"', (email) => {
    expect(codes({ email })).toEqual(['email-invalid']);
  });

  it('biên độ dài nội dung tính sau khi bỏ khoảng trắng đầu cuối', () => {
    expect(codes({ message: 'a'.repeat(MESSAGE_MIN_LENGTH - 1) })).toEqual(['message-too-short']);
    expect(codes({ message: `  ${'a'.repeat(MESSAGE_MIN_LENGTH - 1)}  ` })).toEqual(['message-too-short']);
    expect(codes({ message: 'a'.repeat(MESSAGE_MIN_LENGTH) })).toEqual([]);
    expect(codes({ message: 'a'.repeat(MESSAGE_MAX_LENGTH) })).toEqual([]);
    expect(codes({ message: 'a'.repeat(MESSAGE_MAX_LENGTH + 1) })).toEqual(['message-too-long']);
  });

  it('trả lỗi theo thứ tự ô trên form', () => {
    expect(validateLetter({ name: '', email: 'x', message: '' }).map((e) => e.field)).toEqual([
      'name',
      'email',
      'message',
    ]);
  });
});
