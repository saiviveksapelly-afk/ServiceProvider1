import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const localUploadsDirectory = path.resolve(fileURLToPath(new URL('../../uploads/private/', import.meta.url)));
const contentTypeFor = (name) => ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf' })[path.extname(name).toLowerCase()];

export const createStoredFileName = (mimeType) => {
  const extension = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' })[mimeType];
  if (!extension) throw new Error('Unsupported private file type.');
  return `${crypto.randomUUID()}${extension}`;
};

export const storePrivateFile = async (file, env) => {
  const name = file.filename || createStoredFileName(file.mimetype);
  if (env?.PROVIDER_FILES) {
    await env.PROVIDER_FILES.put(name, file.buffer, {
      httpMetadata: { contentType: file.mimetype },
      customMetadata: { originalName: path.basename(file.originalname || name) },
    });
    return name;
  }

  const fs = await import('node:fs/promises');
  await fs.mkdir(localUploadsDirectory, { recursive: true });
  await fs.writeFile(path.join(localUploadsDirectory, name), file.buffer, { flag: 'wx' });
  return name;
};

const safeName = (name) => typeof name === 'string' && path.basename(name) === name;

export const deletePrivateFile = async (name, env) => {
  if (!safeName(name)) return;
  if (env?.PROVIDER_FILES) return env.PROVIDER_FILES.delete(name);
  const fs = await import('node:fs/promises');
  try { await fs.unlink(path.join(localUploadsDirectory, name)); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
};

export const readPrivateFile = async (name, env) => {
  if (!safeName(name)) return null;
  if (env?.PROVIDER_FILES) {
    const object = await env.PROVIDER_FILES.get(name);
    if (!object) return null;
    return { body: new Uint8Array(await object.arrayBuffer()), contentType: object.httpMetadata?.contentType || contentTypeFor(name) };
  }
  const fs = await import('node:fs/promises');
  try {
    const body = await fs.readFile(path.join(localUploadsDirectory, name));
    return { body, contentType: contentTypeFor(name) };
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
};
