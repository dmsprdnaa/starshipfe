const IGNORED_FOLDER_SEGMENTS = new Set([
  'node_modules',
  '.git',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '__pycache__',
  '.venv',
  'venv',
  '.cache',
  '__MACOSX'
]);

const IGNORED_FILENAMES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini']);

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function deflateRawIfSupported(data: Uint8Array): Promise<{ bytes: Uint8Array; method: number }> {
  if (typeof CompressionStream === 'undefined' || data.length < 128) {
    return { bytes: data, method: 0 };
  }
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    void writer.write(data as unknown as BufferSource);
    void writer.close();
    const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    if (compressed.length < data.length) {
      return { bytes: compressed, method: 8 };
    }
  } catch {
    // Fallback to stored (uncompressed) entry if deflate-raw is unsupported.
  }
  return { bytes: data, method: 0 };
}

export function shouldIgnoreFolderEntry(relPath: string): boolean {
  const parts = relPath.replace(/\\/g, '/').split('/').filter(Boolean);
  if (parts.length === 0) return true;
  const base = parts[parts.length - 1];
  if (IGNORED_FILENAMES.has(base)) return true;
  return parts.some((seg) => IGNORED_FOLDER_SEGMENTS.has(seg));
}

export async function packFolderAsZip(
  files: FileList | File[],
  folderNameHint = 'project-bundle'
): Promise<{ file: File; includedCount: number; skippedCount: number }> {
  const fileArray = Array.from(files);
  const encoder = new TextEncoder();

  let rootPrefix = '';
  const firstRel = (fileArray[0] as File & { webkitRelativePath?: string })?.webkitRelativePath || '';
  if (firstRel.includes('/')) {
    rootPrefix = firstRel.split('/')[0] + '/';
  }
  const cleanFolderName =
    (rootPrefix.replace(/\/$/, '') || folderNameHint)
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project-bundle';

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  let includedCount = 0;
  let skippedCount = 0;

  for (const f of fileArray) {
    const rawRel = ((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name).replace(
      /\\/g,
      '/'
    );
    const rel = rootPrefix && rawRel.startsWith(rootPrefix) ? rawRel.slice(rootPrefix.length) : rawRel;
    if (!rel || shouldIgnoreFolderEntry(rel)) {
      skippedCount++;
      continue;
    }

    const rawBytes = new Uint8Array(await f.arrayBuffer());
    const checksum = crc32(rawBytes);
    const { bytes: payloadBytes, method } = await deflateRawIfSupported(rawBytes);
    const nameBytes = encoder.encode(rel);

    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, method, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, payloadBytes.length, true);
    lv.setUint32(22, rawBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    new Uint8Array(localHeader, 30).set(nameBytes);

    const localHeaderBytes = new Uint8Array(localHeader);
    localParts.push(localHeaderBytes, payloadBytes);

    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(centralHeader);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, method, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, payloadBytes.length, true);
    cv.setUint32(24, rawBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(centralHeader, 46).set(nameBytes);

    centralParts.push(new Uint8Array(centralHeader));
    offset += localHeaderBytes.length + payloadBytes.length;
    includedCount++;
  }

  if (includedCount === 0) {
    throw new Error('Folder tidak berisi file project yang dapat dideploy (selain node_modules/.git).');
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  const endRecord = new ArrayBuffer(22);
  const ev = new DataView(endRecord);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, includedCount, true);
  ev.setUint16(10, includedCount, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const zipBlob = new Blob([...(localParts as BlobPart[]), ...(centralParts as BlobPart[]), endRecord], {
    type: 'application/zip'
  });
  return {
    file: new File([zipBlob], `${cleanFolderName}.zip`, { type: 'application/zip' }),
    includedCount,
    skippedCount
  };
}
