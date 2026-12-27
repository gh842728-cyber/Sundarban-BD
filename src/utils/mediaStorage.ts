import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../lib/firebase';
import { compressImage } from './imageCompressor';

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bstr = atob(parts[1] || '');
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Compresses an uploaded File or DataURL and tries Firebase Storage first
 * (with a tight 4.5s timeout so it never hangs if Storage rules/CORS aren't enabled).
 * Falls back cleanly to a compact DataURL (<= 110KB) that syncs across all devices via Firestore.
 */
export async function uploadMediaImage(
  fileOrUrl: File | string,
  folder: 'products' | 'banners' | 'offers'
): Promise<string> {
  if (typeof fileOrUrl === 'string' && !fileOrUrl.startsWith('data:image')) {
    return fileOrUrl.trim();
  }

  const maxW = folder === 'banners' ? 1280 : 800;
  const maxH = folder === 'banners' ? 720 : 800;
  const quality = folder === 'banners' ? 0.8 : 0.75;

  const compressedDataUrl = await compressImage(fileOrUrl, maxW, maxH, quality);
  if (!compressedDataUrl) {
    throw new Error('ছবি প্রসেস করা যায়নি');
  }

  // Attempt Firebase Storage upload with a fast timeout fallback
  if (storage && compressedDataUrl.startsWith('data:image')) {
    try {
      const blob = dataUrlToBlob(compressedDataUrl);
      const uniqueName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const storageRef = ref(storage, uniqueName);

      const uploadPromise = (async () => {
        const snapshot = await uploadBytes(storageRef, blob, {
          contentType: blob.type || 'image/jpeg',
          cacheControl: 'public, max-age=31536000',
        });
        return await getDownloadURL(snapshot.ref);
      })();

      const timeoutPromise = new Promise<string>((_, reject) =>
        setTimeout(() => reject(new Error('storage_timeout')), 4500)
      );

      const downloadUrl = await Promise.race([uploadPromise, timeoutPromise]);
      if (downloadUrl && downloadUrl.startsWith('http')) {
        return downloadUrl;
      }
    } catch {
      // Fall back transparently to compacted DataURL below
    }
  }

  // Ensure DataURL fallback stays lightweight for fast real-time Firestore sync (<= 110KB)
  if (compressedDataUrl.length > 110 * 1024) {
    const fallbackW = folder === 'banners' ? 960 : 640;
    const fallbackH = folder === 'banners' ? 540 : 640;
    let compact = await compressImage(compressedDataUrl, fallbackW, fallbackH, 0.6);
    if (compact.length > 110 * 1024) {
      compact = await compressImage(compact, 520, 520, 0.5);
    }
    return compact;
  }

  return compressedDataUrl;
}

/**
 * Keeps standard URLs intact and shrinks base64 thumbnails down to ~8-12KB
 * so OrderItem.image always saves cleanly inside Firestore order documents.
 */
export async function createSmallOrderThumb(imgUrl?: string): Promise<string> {
  if (!imgUrl) return '';
  const trimmed = imgUrl.trim();
  if (!trimmed.startsWith('data:image')) {
    return trimmed;
  }
  if (trimmed.length <= 24 * 1024) {
    return trimmed;
  }
  try {
    return await compressImage(trimmed, 140, 140, 0.55);
  } catch {
    return '';
  }
}

/**
 * Attempts uploading a general downloadable file (PDF, image, doc, apk, etc.)
 * to Firebase Storage with a bounded timeout, returning the download URL or null on fallback.
 */
export async function uploadShortcutFileToStorage(file: File): Promise<string | null> {
  if (!storage || !file) return null;
  try {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'download';
    const storageRef = ref(storage, `shortcut-downloads/${Date.now()}-${cleanName}`);

    const uploadPromise = (async () => {
      const snapshot = await uploadBytes(storageRef, file, {
        contentType: file.type || 'application/octet-stream',
        contentDisposition: `attachment; filename="${cleanName}"`,
      });
      return await getDownloadURL(snapshot.ref);
    })();

    const timeoutPromise = new Promise<string | null>((resolve) =>
      setTimeout(() => resolve(null), 6000)
    );

    const url = await Promise.race([uploadPromise, timeoutPromise]);
    return url && url.startsWith('http') ? url : null;
  } catch {
    return null;
  }
}
