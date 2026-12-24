import { UpdateUserPayload } from '../models/auth.interface';

export interface EditableProfile {
  name: string;
  email: string;
  phone: string;
}

export function getProfileUpdatePayload(
  profile: EditableProfile,
  originalProfile: EditableProfile
): UpdateUserPayload {
  const payload: UpdateUserPayload = {};

  for (const field of ['name', 'email', 'phone'] as const) {
    const value = profile[field].trim();
    if (value !== originalProfile[field].trim()) {
      payload[field] = value;
    }
  }

  return payload;
}
