import { recognize } from "tesseract.js";

function normalizeOcrText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u202f\u00a0]/g, " ")
    .replace(/\r/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractTextFromImage(imagePath: string): Promise<string> {
  try {
    const result = await recognize(imagePath, "eng");
    return normalizeOcrText(result.data.text ?? "");
  } catch {
    return "";
  }
}
