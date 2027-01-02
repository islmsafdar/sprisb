// R2 image upload with magic-byte validation (never trust client MIME/filename).

export async function putImage(bucket, file, prefix = "img") {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length > 5 * 1024 * 1024) throw new Error("Each image must be under 5 MB.");

  const isWebp = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isWebp && !isPng && !isJpg) throw new Error("Only WebP, PNG, or JPEG images are allowed.");

  const ext = isWebp ? "webp" : isPng ? "png" : "jpg";
  const key = `${prefix}/${crypto.randomUUID()}.${ext}`;
  await bucket.put(key, bytes, { httpMetadata: { contentType: `image/${ext}` } });
  return { key, ext };
}

export async function deleteImages(bucket, keys) {
  for (const key of keys) if (key) await bucket.delete(key);
}
