import { getProfileUpdatePayload } from './profile-update';

describe('getProfileUpdatePayload', () => {
  const originalProfile = {
    name: 'Omar Nassar',
    email: 'omar@example.com',
    phone: '01012345678'
  };

  it('omits unchanged fields so the API receives only the edits', () => {
    expect(getProfileUpdatePayload(
      { ...originalProfile, name: 'Omar Emad Nassar' },
      originalProfile
    )).toEqual({ name: 'Omar Emad Nassar' });
  });

  it('includes email only when it changes', () => {
    expect(getProfileUpdatePayload(
      { ...originalProfile, email: 'new@example.com' },
      originalProfile
    )).toEqual({ email: 'new@example.com' });
  });

  it('trims submitted values and ignores whitespace-only changes', () => {
    expect(getProfileUpdatePayload(
      { ...originalProfile, name: ' Omar Nassar ' },
      originalProfile
    )).toEqual({});
  });
});
