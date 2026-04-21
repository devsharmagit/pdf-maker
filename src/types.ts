export type SupportedImageFormat = "png" | "jpg";

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PageConfig {
  width: number;
  height: number;
  firstPageMargins: Margins;
  regularMargins: Margins;
}

export interface ImageItem {
  absolutePath: string;
  fileName: string;
  timestamp: Date;
  queryText: string;
  ocrText: string;
  format: SupportedImageFormat;
  width: number;
  height: number;
  imageBuffer: Buffer;
}

export interface QueryLayout {
  headingText: string;
  headingHeight: number;
  handwritingHeight: number;
  totalHeight: number;
}

export interface BlockLayout {
  image: ImageItem;
  drawWidth: number;
  drawHeight: number;
  queryLayout: QueryLayout;
  totalHeight: number;
}

export interface RenderOptions {
  imagesDir: string;
  outputPdfPath: string;
}
