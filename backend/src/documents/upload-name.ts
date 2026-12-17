/** Multer can interpret UTF-8 filename bytes as Latin-1. Only repair a valid UTF-8 round trip. */
export function normalizeUploadName(name: string): string {
  if (!/[\u0080-\u00ff]/.test(name) || /[^\u0000-\u00ff]/.test(name)) return name.normalize('NFC');
  const bytes=Buffer.from(name,'latin1');
  const decoded=bytes.toString('utf8');
  if (decoded.includes('\ufffd') || !Buffer.from(decoded,'utf8').equals(bytes)) return name.normalize('NFC');
  return decoded.normalize('NFC');
}
