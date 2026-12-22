import type { ProjectFileDraft } from "./types";

export function mergeDraftFilesAfterSave(
  current: ProjectFileDraft[],
  submitted: ProjectFileDraft[],
  synced: ProjectFileDraft[]
): ProjectFileDraft[] {
  if (current === submitted) return synced;

  const syncedIdBySubmittedId = new Map<string, string>();
  submitted.forEach((file, index) => {
    const syncedFile = synced[index];
    if (syncedFile) syncedIdBySubmittedId.set(file.id, syncedFile.id);
  });

  return current.map((file) => {
    const syncedId = syncedIdBySubmittedId.get(file.id);
    if (!syncedId || syncedId === file.id) return file;
    return { ...file, id: syncedId };
  });
}
