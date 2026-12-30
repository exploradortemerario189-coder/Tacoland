export function cifrar(clave: string): Promise<{ salt: string; hash: string }>;
export function verificar(clave: string, salt: string, hash: string, pepper?: string): Promise<boolean>;
export function nuevoToken(): string;
export function huella(t: string): string;
export const PROVISIONAL: string;
export function cifrarProvisional(clave: string): Promise<{ salt: string; hash: string }>;
