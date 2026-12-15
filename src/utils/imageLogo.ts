const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION = 280;

export function isValidLogoDataUrl(value: string | null | undefined): value is string {
  if (!value || typeof value !== 'string') return false;
  return /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(value.trim());
}

export function compressLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      reject(new Error('يرجى اختيار صورة بصيغة PNG أو JPG أو WEBP أو SVG.'));
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      reject(new Error('حجم الصورة كبير جداً. الحد الأقصى المسموح به هو 5 ميجابايت.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذرت قراءة ملف الشعار.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('ملف الشعار فارغ أو غير صالح.'));
        return;
      }

      if (file.type === 'image/svg+xml' && result.length <= 120_000) {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('تعذر تحميل الصورة لمعالجتها.'));
      img.onload = () => {
        try {
          const width = img.naturalWidth || MAX_DIMENSION;
          const height = img.naturalHeight || MAX_DIMENSION;
          const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
          const targetWidth = Math.max(1, Math.round(width * scale));
          const targetHeight = Math.max(1, Math.round(height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }

          ctx.clearRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

          const pngUrl = canvas.toDataURL('image/png');
          if (pngUrl.length <= 110_000) {
            resolve(pngUrl);
            return;
          }

          const webpUrl = canvas.toDataURL('image/webp', 0.84);
          if (webpUrl.startsWith('data:image/webp') && webpUrl.length < pngUrl.length) {
            resolve(webpUrl);
            return;
          }

          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } catch {
          reject(new Error('حدث خطأ أثناء ضغط الشعار.'));
        }
      };
      img.src = result;
    };

    reader.readAsDataURL(file);
  });
}
