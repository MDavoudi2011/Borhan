export interface VerificationFileInput {
  readonly id: string;
  readonly name: string;
  readonly content: string;
  readonly order_index: number;
}

export async function resolveFilesForVerification<T extends VerificationFileInput>(options: {
  readonly persist: boolean;
  readonly clientFiles: readonly T[] | undefined;
  readonly loadStoredFiles: () => Promise<readonly T[]>;
}): Promise<readonly T[]> {
  if (options.persist) {
    return options.loadStoredFiles();
  }

  if (options.clientFiles && options.clientFiles.length > 0) {
    return options.clientFiles;
  }

  return options.loadStoredFiles();
}
