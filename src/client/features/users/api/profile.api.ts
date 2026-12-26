import type {
  CurrentUserResponse,
  UpdateUserProfileRequest,
  UserProfile,
  UserProfileResponse,
} from '../../../../shared/contracts/users';

export class UserProfileApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch('/api/users' + path, {
    ...options,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new UserProfileApiError(
      response.status,
      body?.error ?? 'request_failed',
    );
  }
  return response.json() as Promise<T>;
}

export const userProfileApi = {
  current: (signal?: AbortSignal) =>
    request<CurrentUserResponse>('/me', { signal }),
  async update(input: UpdateUserProfileRequest): Promise<UserProfile> {
    const response = await request<UserProfileResponse>('/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    return response.profile;
  },
};
