/** Un teléfono que sirve desde cualquier país: con el signo + y el prefijo. */
const PHONE = /^\+[1-9](?: ?\d){7,14}$/;

export const isPhone = (value: string): boolean => PHONE.test(value);
