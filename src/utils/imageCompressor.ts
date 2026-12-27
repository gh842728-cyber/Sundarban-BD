/**
 * High-performance client-side image compressor for mobile phones and cameras.
 * Resizes large smartphone camera photos (3MB-12MB) down to crisp, optimized
 * web images (~30KB-70KB) so they instantly save to Firestore within the 1MB limit
 * and broadcast to all devices in real-time.
 */

export async function compressImage(
  fileOrDataUrl: File | string,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    // If it's a small standard URL like /images/..., return as is
    if (typeof fileOrDataUrl === 'string' && !fileOrDataUrl.startsWith('data:image')) {
      resolve(fileOrDataUrl);
      return;
    }

    const img = new Image();

    const processImage = () => {
      let { width, height } = img;
      if (!width || !height) {
        resolve(typeof fileOrDataUrl === 'string' ? fileOrDataUrl : '');
        return;
      }

      // Calculate aspect ratio
      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(typeof fileOrDataUrl === 'string' ? fileOrDataUrl : '');
        return;
      }

      // Draw clean background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Smooth scaling
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      // Compress to JPEG
      let result = canvas.toDataURL('image/jpeg', quality);

      // If still larger than 500KB (e.g., highly detailed image), do a second pass at lower quality
      if (result.length > 500 * 1024) {
        result = canvas.toDataURL('image/jpeg', 0.55);
      }

      // If still larger than 400KB, resize canvas smaller (500x500)
      if (result.length > 400 * 1024) {
        const miniCanvas = document.createElement('canvas');
        miniCanvas.width = Math.round(width * 0.7);
        miniCanvas.height = Math.round(height * 0.7);
        const miniCtx = miniCanvas.getContext('2d');
        if (miniCtx) {
          miniCtx.fillStyle = '#ffffff';
          miniCtx.fillRect(0, 0, miniCanvas.width, miniCanvas.height);
          miniCtx.drawImage(canvas, 0, 0, miniCanvas.width, miniCanvas.height);
          result = miniCanvas.toDataURL('image/jpeg', 0.6);
        }
      }

      resolve(result);
    };

    img.onload = processImage;
    img.onerror = () => {
      resolve(typeof fileOrDataUrl === 'string' ? fileOrDataUrl : '');
    };

    if (typeof fileOrDataUrl === 'string') {
      img.src = fileOrDataUrl;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = (e.target?.result as string) || '';
      };
      reader.onerror = () => {
        reject(new Error('ফাইল পড়তে সমস্যা হয়েছে'));
      };
      reader.readAsDataURL(fileOrDataUrl);
    }
  });
}
