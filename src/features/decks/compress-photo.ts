const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const MAX_WIDTH_PX = 640;
const MAX_HEIGHT_PX = 480;

// WebKit may supply an empty MIME type even for a valid WebP file.
async function hasSupportedHeader(file: Blob) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const header = String.fromCharCode(...bytes);
  return header.startsWith('\xff\xd8\xff') || header.startsWith('\x89PNG\r\n\x1a\n')
    || (header.startsWith('RIFF') && header.endsWith('WEBP'));
}

// Redrawing just the pixels removes camera metadata, including GPS coordinates.
export async function compressPhoto(file: File): Promise<Blob> {
  if (file.size > MAX_FILE_SIZE_BYTES || !(await hasSupportedHeader(file))) {
    throw new Error('Unsupported image');
  }
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const scale = Math.min(1, MAX_WIDTH_PX / image.naturalWidth, MAX_HEIGHT_PX / image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const encode = (type: string) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, 0.78));
    const webp = await encode('image/webp');
    // Some versions of Safari silently encode PNG instead of WebP.
    const result = webp?.type === 'image/webp' ? webp : await encode('image/jpeg');
    if (!result) throw new Error('Encoding failed');
    return result;
  } finally { URL.revokeObjectURL(url); }
}
