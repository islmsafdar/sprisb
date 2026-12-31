// Resize images in the browser to WebP + a small thumbnail before upload.
// Keeps R2 storage and bandwidth low without any server-side image library.

async function toBlob(canvas, quality = 0.8) {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
}

async function resize(file, maxEdge, quality) {
  let source, width, height, close;
  try {
    const bitmap = await createImageBitmap(file);
    source = bitmap; width = bitmap.width; height = bitmap.height; close = () => bitmap.close();
  } catch {
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await img.decode();
      source = img; width = img.naturalWidth; height = img.naturalHeight; close = () => URL.revokeObjectURL(url);
    } catch { return file; }
  }
  try {
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(source, 0, 0, w, h);
    const blob = await toBlob(canvas, quality);
    return blob || file;
  } finally { close?.(); }
}

export async function prepareImages(fileList, maxFiles = 6) {
  const files = [...(fileList || [])].slice(0, maxFiles);
  const originals = [];
  const thumbs = [];
  for (const file of files) {
    originals.push(await resize(file, 1400, 0.82));
    thumbs.push(await resize(file, 500, 0.75));
  }
  return { originals, thumbs };
}
