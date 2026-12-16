/**
 * UUID v4 para o `client_message_id`. Ele só precisa ser único entre as mensagens de quem
 * envia (o servidor deduplica por remetente). Usa o gerador do ambiente quando existe e,
 * sem ele, `Math.random`, para não exigir um módulo nativo novo no app.
 */
export function createClientMessageId(): string {
  const native = globalThis.crypto as
    { randomUUID?: () => string; getRandomValues?: (array: Uint8Array) => Uint8Array } | undefined;
  if (typeof native?.randomUUID === 'function') return native.randomUUID().toLowerCase();

  const bytes = new Uint8Array(16);
  if (typeof native?.getRandomValues === 'function') {
    native.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index++) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  // Versão 4 e variante RFC 4122.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
