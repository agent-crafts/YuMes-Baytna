export interface FamilyDeletionRepository {
  delete(familyId: string, actorId: string): Promise<boolean>;
  exists(familyId: string): Promise<boolean>;
}

// Preserve idempotent deletion and retry a concurrent change once.
export async function deleteFamilyWithRetry(repository: FamilyDeletionRepository, familyId: string, actorId: string): Promise<boolean> {
  let deleted = await repository.delete(familyId, actorId);
  if (!deleted && await repository.exists(familyId)) {
    deleted = await repository.delete(familyId, actorId);
  }
  return deleted || !(await repository.exists(familyId));
}
