import path from "node:path";
import { collectImages } from "./images";
import { renderPdf } from "./pdf";
import { RenderOptions } from "./types";

function parseArgs(): RenderOptions {
  const args = process.argv.slice(2);

  const imagesArgIndex = args.indexOf("--imagesDir");
  const outputArgIndex = args.indexOf("--output");

  const imagesDir =
    imagesArgIndex >= 0 && args[imagesArgIndex + 1]
      ? path.resolve(process.cwd(), args[imagesArgIndex + 1])
      : path.resolve(process.cwd(), "images");

  const outputPdfPath =
    outputArgIndex >= 0 && args[outputArgIndex + 1]
      ? path.resolve(process.cwd(), args[outputArgIndex + 1])
      : path.resolve(process.cwd(), "output.pdf");

  return { imagesDir, outputPdfPath };
}

async function main(): Promise<void> {
  const options = parseArgs();
  const images = await collectImages(options.imagesDir);

  if (images.length === 0) {
    throw new Error(`No supported image files found in ${options.imagesDir}`);
  }

  await renderPdf(images, options.outputPdfPath);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`PDF generation failed: ${message}\n`);
  process.exitCode = 1;
});
