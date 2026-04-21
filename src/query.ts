import {
  MAX_HANDWRITING_LINES,
  MIN_HANDWRITING_LINES,
  QUERY_LINE_HEIGHT
} from "./config";
import { QueryLayout } from "./types";

const SQL_START_PATTERN = /\b(select|with|insert|update|delete|replace|create|alter|drop)\b/i;
const SQL_CONTINUATION_PATTERN =
  /\b(from|where|join|left\s+join|right\s+join|inner\s+join|group\s+by|order\s+by|having|limit|offset|union|case|when|then|else|end|on|and|or)\b/i;
const RESULT_TABLE_PATTERN = /^(\+-[-+]+-\+|\|.*\|)$/;
const RESULT_SUMMARY_PATTERN = /\b(rows?\s+in\s+set|affected\s+rows|execution\s+time|records?:)\b/i;

function formatDateLabel(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function inferQueryText(fileName: string, timestamp: Date): string {
  const cleaned = fileName
    .normalize("NFKC")
    .replace(/[\u202f\u00a0]/g, " ")
    .replace(/\.[^.]+$/, "")
    .replace(/^screenshot\s*/i, "")
    .replace(/\s+at\s+/i, " ")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length > 0) {
    return cleaned;
  }

  return `Inferred query context from ${formatDateLabel(timestamp)}`;
}

export function selectQueryText(ocrText: string, fileName: string, timestamp: Date): string {
  const extractedQuery = extractMySqlQueryFromOcr(ocrText);

  if (extractedQuery.length >= 12) {
    return extractedQuery;
  }

  const normalizedOcr = ocrText
    .normalize("NFKC")
    .replace(/[\u202f\u00a0]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (normalizedOcr.length >= 12) {
    return normalizedOcr;
  }

  return inferQueryText(fileName, timestamp);
}

function normalizeLine(line: string): string {
  return line
    .normalize("NFKC")
    .replace(/[\u202f\u00a0]/g, " ")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMySqlQueryFromOcr(ocrText: string): string {
  const normalized = ocrText
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => normalizeLine(line))
    .filter((line) => line.length > 0);

  if (normalized.length === 0) {
    return "";
  }

  const startIndex = normalized.findIndex((line) => SQL_START_PATTERN.test(line));
  if (startIndex < 0) {
    return "";
  }

  const picked: string[] = [];
  let nonSqlStreak = 0;

  for (let i = startIndex; i < normalized.length; i += 1) {
    const line = normalized[i];

    if (RESULT_TABLE_PATTERN.test(line) || RESULT_SUMMARY_PATTERN.test(line)) {
      break;
    }

    const isSqlish = SQL_START_PATTERN.test(line) || SQL_CONTINUATION_PATTERN.test(line);
    if (!isSqlish && picked.length > 0) {
      nonSqlStreak += 1;
      if (nonSqlStreak >= 2) {
        break;
      }
    } else {
      nonSqlStreak = 0;
    }

    picked.push(line);

    if (line.includes(";")) {
      break;
    }

    if (picked.length >= 12) {
      break;
    }
  }

  return picked.join("\n").trim();
}

function estimateLegacyWritingHeight(queryText: string): number {
  const normalized = queryText.replace(/\r/g, "\n");
  const explicitLineCount = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0).length;

  const words = normalized.replace(/\n/g, " ").split(/\s+/).filter(Boolean).length;
  const estimatedByWords = Math.ceil(words / 8);
  const estimatedLines = Math.max(explicitLineCount, estimatedByWords);

  const handwritingLines = Math.min(
    MAX_HANDWRITING_LINES,
    Math.max(MIN_HANDWRITING_LINES, estimatedLines)
  );

  return handwritingLines * QUERY_LINE_HEIGHT;
}

export function buildQueryLayout(queryText: string, ocrText?: string): QueryLayout {
  const sourceQuery = queryText.trim().length > 0 ? queryText : (ocrText ?? "");
  const baselineHeight = Math.ceil(estimateLegacyWritingHeight(sourceQuery) * 1.5);
  const handwritingHeightRaw = Math.max(QUERY_LINE_HEIGHT * MIN_HANDWRITING_LINES, baselineHeight);
  const handwritingHeight =
    Math.ceil(handwritingHeightRaw / QUERY_LINE_HEIGHT) * QUERY_LINE_HEIGHT;

  return {
    headingText: "",
    headingHeight: 0,
    handwritingHeight,
    totalHeight: handwritingHeight
  };
}
