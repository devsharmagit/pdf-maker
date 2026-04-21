import { PageConfig } from "./types";

// PDF points at 72 DPI. A4 is 595.28 x 841.89 points.
export const A4_PAGE: PageConfig = {
  width: 595.28,
  height: 841.89,
  firstPageMargins: {
    top: 96,
    right: 36,
    bottom: 36,
    left: 54
  },
  regularMargins: {
    top: 54,
    right: 36,
    bottom: 36,
    left: 54
  }
};

export const BLOCK_GAP = 24;
export const QUERY_TO_IMAGE_GAP = 10;
export const QUERY_LINE_HEIGHT = 18;
export const MIN_HANDWRITING_LINES = 2;
export const MAX_HANDWRITING_LINES = 8;
export const MIN_WRITING_HEIGHT = 72;

export const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg"]);
