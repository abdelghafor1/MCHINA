const MOROCCAN_PHONE_REGEX = /^(\+212|0)[5-7]\d{8}$/;

export const normalizeMoroccanPhone = (phone: string) =>
  phone
    .replace(/[^\d+]/g, "")
    .replace(/^00212/, "+212")
    .replace(/^0([5-7]\d{8})$/, "+212$1");

export const isValidMoroccanPhone = (phone: string) =>
  MOROCCAN_PHONE_REGEX.test(normalizeMoroccanPhone(phone));

export const maskMoroccanPhone = (phone: string) => {
  const normalized = normalizeMoroccanPhone(phone);
  const international = normalized.startsWith("0")
    ? `+212${normalized.slice(1)}`
    : normalized;
  const prefix = international.slice(0, 6);
  const suffix = international.slice(-2);

  return `${prefix} •• ••• •${suffix}`;
};
