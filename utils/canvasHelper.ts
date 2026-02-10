
import { Field } from '../types';

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    if (!src) return reject(new Error("Empty image source"));
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
};

export async function drawIDCard(
  templateSrc: string,
  fields: Field[],
  data: Record<string, string>
): Promise<Blob> {
  const img = await loadImage(templateSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) throw new Error("Could not get canvas context");

  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  ctx.drawImage(img, 0, 0);

  for (const field of fields) {
    const x = (field.x / 100) * canvas.width;
    const y = (field.y / 100) * canvas.height;
    const w = (field.width / 100) * canvas.width;
    const h = (field.height / 100) * canvas.height;

    if (field.type === 'qr') {
      const qrSrc = data['qr'];
      if (qrSrc) {
        try {
          const qrImg = await loadImage(qrSrc);
          ctx.drawImage(qrImg, x, y, w, h);
        } catch (e) { console.error(e); }
      }
    } 
    else if (field.type === 'image') {
      const imgUrl = data[field.name];
      if (imgUrl) {
        try {
          const contentImg = await loadImage(imgUrl);
          ctx.drawImage(contentImg, x, y, w, h);
        } catch (e) {
          ctx.fillStyle = '#f3f4f6';
          ctx.fillRect(x, y, w, h);
        }
      }
    }
    else {
      const text = data[field.name] || '';
      const style = field.fontConfig || {
        family: 'Inter',
        color: '#000000',
        weight: 'bold',
        style: 'normal',
        align: 'center',
        autoSize: true
      };
      
      ctx.save();
      ctx.fillStyle = style.color;
      ctx.textAlign = style.align;
      ctx.textBaseline = "middle";
      
      let fontSize = style.autoSize ? Math.floor(h * 0.7) : (style.manualSize || 20);
      ctx.font = `${style.style} ${style.weight} ${fontSize}px ${style.family}`;
      
      if (style.autoSize) {
        while (ctx.measureText(text).width > w * 0.9 && fontSize > 4) {
          fontSize -= 1;
          ctx.font = `${style.style} ${style.weight} ${fontSize}px ${style.family}`;
        }
      }

      let drawX = x + w / 2;
      if (style.align === 'left') drawX = x + (w * 0.05);
      if (style.align === 'right') drawX = x + (w * 0.95);

      ctx.fillText(text, drawX, y + h / 2);
      ctx.restore();
    }
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Canvas export failed"));
    }, 'image/png', 1.0);
  });
}
