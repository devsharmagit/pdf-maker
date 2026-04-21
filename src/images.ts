import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { IMAGE_EXTENSIONS } from "./config";
import { extractTextFromImage } from "./ocr";
import { selectQueryText } from "./query";
import { ImageItem, SupportedImageFormat } from "./types";

function parseTimestampFromFileName(fileName: string): Date {
  const normalized = fileName
    .normalize("NFKC")
    .replace(/[\u202f\u00a0]/g, " ");

  const match = normalized.match(
    /(\d{4})-(\d{2})-(\d{2}).*?(\d{1,2})\.(\d{2})\.(\d{2})\s*([AP]M)/i
  );

  if (!match) {
    throw new Error(`Unable to parse timestamp from filename: ${fileName}`);
  }

  const [, year, month, day, rawHour, minute, second, meridiem] = match;
  let hour = Number(rawHour);

  if (meridiem.toUpperCase() === "PM" && hour < 12) {
    hour += 12;
  }

  if (meridiem.toUpperCase() === "AM" && hour === 12) {
    hour = 0;
  }

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    hour,
    Number(minute),
    Number(second)
  );
}

function toSupportedFormat(ext: string): SupportedImageFormat {
  if (ext === ".png") {
    return "png";
  }

  return "jpg";
}

export async function collectImages(imagesDir: string): Promise<ImageItem[]> {
  const entries = await fs.readdir(imagesDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase()));

  const sortedFiles = files
    .map((fileName) => ({
      fileName,
      timestamp: parseTimestampFromFileName(fileName)
    }))
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  const items: ImageItem[] = [];

  for (const entry of sortedFiles) {
    const { fileName, timestamp } = entry;
    const absolutePath = path.join(imagesDir, fileName);
    const ext = path.extname(fileName).toLowerCase();
    const ocrText = await extractTextFromImage(absolutePath);
    const queryText = selectQueryText(ocrText, fileName, timestamp);

    const pipeline = sharp(absolutePath).rotate();
    const metadata = await pipeline.metadata();

    if (!metadata.width || !metadata.height) {
      throw new Error(`Unable to read image dimensions: ${fileName}`);
    }

    // Normalize image encoding for consistent and sharp PDF embedding.
    const imageBuffer =
      ext === ".png"
        ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
        : await pipeline.jpeg({ quality: 95, chromaSubsampling: "4:4:4" }).toBuffer();

    items.push({
      absolutePath,
      fileName,
      timestamp,
      queryText,
      ocrText,
      format: toSupportedFormat(ext),
      width: metadata.width,
      height: metadata.height,
      imageBuffer
    });
  }

  return items;
}
