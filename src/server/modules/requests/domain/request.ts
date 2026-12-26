import type {
  FamilyRequest,
  RequestAction,
  RequestInput,
} from '../../../../shared/contracts/requests';
export function normalizeTitle(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const title = value.trim();
  return title.length >= 2 && title.length <= 160 ? title : null;
}
export function canPerform(
  request: Pick<FamilyRequest, 'status' | 'requestedById'>,
  actorId: string,
  action: RequestAction,
): boolean {
  switch (action) {
    case 'edit':
    case 'delete':
      return request.status === 'open' && request.requestedById === actorId;
    case 'purchase':
      return request.status === 'open';
  }
}

export function normalizeInput(raw: unknown) {
  const value = typeof raw === 'string' ? { title: raw, quantity: 1, unit: 'piece' } : raw;
  if (!value || typeof value !== 'object' || !('title' in value)) return null;
  const title = normalizeTitle(value.title);
  const quantity = 'quantity' in value ? value.quantity : 1;
  const unit = 'unit' in value ? value.unit : 'piece';
  if (
    !title ||
    typeof quantity !== 'number' ||
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    quantity > 999999 ||
    typeof unit !== 'string' ||
    ![
      'piece',
      'kg',
      'g',
      'liter',
      'ml',
      'pack',
      'tray',
      'box',
      'bottle',
      'bag',
      'sack',
      'egp',
    ].includes(unit)
  )
    return null;
  const itemId = 'itemId' in value ? value.itemId : undefined;
  if (typeof itemId !== 'string' || !itemId.trim() || itemId.length > 128) return null;
  return { title, quantity, unit, itemId };
}

export function normalizeInputs(raw: unknown): RequestInput[] | null {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('requests' in raw) ||
    !Array.isArray(raw.requests) ||
    raw.requests.length === 0 ||
    raw.requests.length > 100
  )
    return null;

  const inputs: RequestInput[] = [];
  const itemIds = new Set<string>();
  for (const value of raw.requests) {
    const input = normalizeInput(value);
    if (!input || itemIds.has(input.itemId)) return null;
    itemIds.add(input.itemId);
    inputs.push(input);
  }
  return inputs;
}
