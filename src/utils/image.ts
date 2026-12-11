export interface PreparedImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
}

function resizeCanvasImage(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): PreparedImage {
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize image processor.');
  }

  ctx.drawImage(img, 0, 0, width, height);
  const mimeType = 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, quality);
  const base64 = dataUrl.split(',')[1] ?? '';

  return { dataUrl, base64, mimeType };
}

export function prepareImageFile(file: File, maxDimension = 1024, quality = 0.84): Promise<PreparedImage> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (JPG, PNG, or WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Failed to read image file.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          resolve(resizeCanvasImage(img, maxDimension, quality));
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('The selected image could not be decoded.'));
      img.src = result;
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function prepareImageFromUrl(url: string, maxDimension = 1024, quality = 0.85): Promise<PreparedImage> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not load specimen photo.');
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const imageEl = new Image();
      imageEl.onload = () => resolve(imageEl);
      imageEl.onerror = () => reject(new Error('Failed to decode specimen photo.'));
      imageEl.src = objectUrl;
    });
    return resizeCanvasImage(img, maxDimension, quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
