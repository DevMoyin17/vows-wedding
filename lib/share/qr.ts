import "server-only";
import QRCode from "qrcode";

const INK = "#241016";

/** The invitation address as an inline SVG QR code (transparent background). */
export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    color: { dark: INK, light: "#0000" },
  });
}

/** A print-ready PNG (white background, 1200px) for cards, signage and programmes. */
export function qrPng(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 1200,
    color: { dark: INK, light: "#ffffff" },
  });
}
