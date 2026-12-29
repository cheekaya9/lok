export const ARABIC_DIGIT_REGEX = /[\u0660-\u0669\u06f0-\u06f9]/g;
const NON_DIGIT_REGEX = /[^\d]/g;

export const normalizeSearchDigits = (value: string): string => {
  if (!value) return "";
  return value
    .replace(ARABIC_DIGIT_REGEX, (d) => {
      const code = d.charCodeAt(0);
      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    })
    .replace(NON_DIGIT_REGEX, "");
};
