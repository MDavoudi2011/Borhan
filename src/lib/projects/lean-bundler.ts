import type { FileLineRange } from "@/lib/projects/types";

export interface BundlableProjectFile {
  readonly id: string;
  readonly name: string;
  readonly content: string;
  readonly order_index: number;
}

export interface BundleProjectResult {
  readonly bundledCode: string;
  readonly fileLineRanges: readonly FileLineRange[];
}

export interface MappedLineLocation {
  readonly fileId: string;
  readonly fileName: string;
  readonly localLine: number;
}

export function sortProjectFilesForBundle<T extends BundlableProjectFile>(
  files: readonly T[]
): T[] {
  return [...files].sort((a, b) => {
    if (a.order_index !== b.order_index) {
      return a.order_index - b.order_index;
    }
    const aMain = a.name.toLowerCase() === "main.lean" ? 1 : 0;
    const bMain = b.name.toLowerCase() === "main.lean" ? 1 : 0;
    if (aMain !== bMain) return aMain - bMain;
    return a.name.localeCompare(b.name);
  });
}

export function bundleProjectFiles(
  files: readonly BundlableProjectFile[]
): BundleProjectResult {
  const sorted = sortProjectFilesForBundle(files);
  const chunks: string[] = [];
  const fileLineRanges: FileLineRange[] = [];
  let cursorLine = 1;

  sorted.forEach((file, idx) => {
    const header = `-- [borhan-file: ${file.name}]`;
    const normalizedContent = file.content
      .replace(/\r\n/g, "\n")
      .replace(/\s+$/, "");
    const contentLineCount =
      normalizedContent.length > 0 ? normalizedContent.split("\n").length : 1;

    const headerLine = cursorLine;
    const startLine = cursorLine + 1;
    const endLine = startLine + contentLineCount - 1;

    chunks.push(
      normalizedContent.length > 0
        ? `${header}\n${normalizedContent}`
        : `${header}\n`
    );

    fileLineRanges.push({
      fileId: file.id,
      fileName: file.name,
      headerLine,
      startLine,
      endLine,
    });

    cursorLine = endLine + (idx < sorted.length - 1 ? 2 : 1);
  });

  return {
    bundledCode: chunks.join("\n\n"),
    fileLineRanges,
  };
}

export function mapDiagnosticLineToFile(
  bundledLine: number,
  fileLineRanges: readonly FileLineRange[]
): MappedLineLocation {
  if (fileLineRanges.length === 0) {
    return {
      fileId: "",
      fileName: "Main.lean",
      localLine: Math.max(1, bundledLine),
    };
  }

  const safeLine = Math.max(1, Math.floor(bundledLine));

  for (const range of fileLineRanges) {
    if (safeLine >= range.startLine && safeLine <= range.endLine) {
      return {
        fileId: range.fileId,
        fileName: range.fileName,
        localLine: safeLine - range.startLine + 1,
      };
    }
    if (safeLine === range.headerLine) {
      return {
        fileId: range.fileId,
        fileName: range.fileName,
        localLine: 1,
      };
    }
  }

  const first = fileLineRanges[0];
  if (safeLine < first.headerLine) {
    return {
      fileId: first.fileId,
      fileName: first.fileName,
      localLine: 1,
    };
  }

  for (let i = fileLineRanges.length - 1; i >= 0; i--) {
    const range = fileLineRanges[i];
    if (safeLine > range.endLine) {
      return {
        fileId: range.fileId,
        fileName: range.fileName,
        localLine: Math.max(1, range.endLine - range.startLine + 1),
      };
    }
  }

  const last = fileLineRanges[fileLineRanges.length - 1];
  return {
    fileId: last.fileId,
    fileName: last.fileName,
    localLine: Math.max(1, last.endLine - last.startLine + 1),
  };
}
