import fs from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { A4_PAGE, BLOCK_GAP, QUERY_TO_IMAGE_GAP } from "./config";
import { buildBlockLayout } from "./layout";
import { ImageItem } from "./types";

export async function renderPdf(images: ImageItem[], outputPath: string): Promise<void> {
  const pdf = await PDFDocument.create();

  let pageIndex = 0;
  let page = pdf.addPage([A4_PAGE.width, A4_PAGE.height]);
  let margins = A4_PAGE.firstPageMargins;
  let currentY = A4_PAGE.height - margins.top;

  const addNextPage = (): void => {
    pageIndex += 1;
    page = pdf.addPage([A4_PAGE.width, A4_PAGE.height]);
    margins = A4_PAGE.regularMargins;
    currentY = A4_PAGE.height - margins.top;
  };

  for (const image of images) {
    let block = buildBlockLayout(image, margins, A4_PAGE.width);
    let remainingHeight = currentY - margins.bottom;

    if (block.queryLayout.totalHeight > remainingHeight) {
      addNextPage();
      block = buildBlockLayout(image, margins, A4_PAGE.width);
      remainingHeight = currentY - margins.bottom;
    }

    // Reserve writing area on the current page; image may continue on a new page.
    currentY -= block.queryLayout.totalHeight;

    const imageRequiredHeight = QUERY_TO_IMAGE_GAP + block.drawHeight;
    remainingHeight = currentY - margins.bottom;

    if (imageRequiredHeight > remainingHeight) {
      addNextPage();
      block = buildBlockLayout(image, margins, A4_PAGE.width);
      remainingHeight = currentY - margins.bottom;
    }

    if (block.drawHeight > remainingHeight) {
      addNextPage();
      block = buildBlockLayout(image, margins, A4_PAGE.width);
    }

    const imageTopY = currentY - QUERY_TO_IMAGE_GAP;
    const imageBottomY = imageTopY - block.drawHeight;

    const embedded =
      image.format === "png"
        ? await pdf.embedPng(image.imageBuffer)
        : await pdf.embedJpg(image.imageBuffer);

    page.drawImage(embedded, {
      x: A4_PAGE.width - margins.right - block.drawWidth,
      y: imageBottomY,
      width: block.drawWidth,
      height: block.drawHeight
    });

    currentY = imageBottomY - BLOCK_GAP;
  }

  const bytes = await pdf.save({ useObjectStreams: false });
  await fs.writeFile(outputPath, bytes);

  const totalPages = pageIndex + 1;
  process.stdout.write(`Generated ${outputPath} with ${images.length} blocks on ${totalPages} pages.\n`);
}
