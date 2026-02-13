const UID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function generateUid(length = 8): string {
  let uid = '';

  for (let i = 0; i < length; i += 1) {
    uid += UID_CHARS.charAt(Math.floor(Math.random() * UID_CHARS.length));
  }

  return uid;
}

export async function generateUniqueUid(
  exists: (uid: string) => Promise<boolean>,
  length = 8
): Promise<string> {
  let uid = generateUid(length);

  while (await exists(uid)) {
    uid = generateUid(length);
  }

  return uid;
}

