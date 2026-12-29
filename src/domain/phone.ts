const PHONE = /^\+[1-9](?: ?\d){7,14}$/;

export const isPhone = (value: string): boolean => PHONE.test(value);
