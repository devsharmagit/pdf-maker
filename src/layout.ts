import { A4_PAGE, BLOCK_GAP, QUERY_TO_IMAGE_GAP } from "./config";
import { buildQueryLayout } from "./query";
import { BlockLayout, ImageItem, Margins } from "./types";

function getMaxImageHeightForPage(margins: Margins, queryHeight: number): number {
  const contentHeight = A4_PAGE.height - margins.top - margins.bottom;
  return Math.max(80, contentHeight - queryHeight - QUERY_TO_IMAGE_GAP - BLOCK_GAP);
}

export function buildBlockLayout(
  image: ImageItem,
  margins: Margins,
  pageWidth: number
): BlockLayout {
  const queryLayout = buildQueryLayout(image.queryText, image.ocrText);
  const availableWidth = pageWidth - margins.left - margins.right;

  const widthScale = availableWidth / image.width;
  const maxImageHeight = getMaxImageHeightForPage(margins, queryLayout.totalHeight);
  const heightScale = maxImageHeight / image.height;
  const scale = Math.min(1, widthScale, heightScale);

  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const totalHeight = queryLayout.totalHeight + QUERY_TO_IMAGE_GAP + drawHeight + BLOCK_GAP;

  return {
    image,
    drawWidth,
    drawHeight,
    queryLayout,
    totalHeight
  };
}

export function getUsableHeight(margins: Margins): number {
  return A4_PAGE.height - margins.top - margins.bottom;
}
