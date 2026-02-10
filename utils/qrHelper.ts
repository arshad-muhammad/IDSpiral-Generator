
/**
 * Since we can't easily import qrcode in this specific environment, 
 * we'll use a public API or a simple mock that looks like a QR code.
 * For a production app, use 'import QRCode from "qrcode";'
 */
export async function generateQRCode(data: string): Promise<string> {
  // Using a public QR generation API for the demo
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(data)}`;
}
