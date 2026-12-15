import { Capacitor } from '@capacitor/core';
import { Media } from '@capacitor-community/media';

const ALBUM_NAME = 'Embrace HD';

function toFileUrl(uri: string): string {
  if (uri.startsWith('file://') || uri.startsWith('content://') || uri.startsWith('data:')) {
    return uri;
  }
  if (uri.startsWith('/')) return `file://${uri}`;
  return uri;
}

/**
 * Save HD video into the device Gallery / Photos (app album "Embrace HD").
 * Uses MediaStore without androidGalleryMode — no READ_MEDIA_* required.
 */
export async function saveVideoToDevice(sourceUri: string): Promise<string> {
  if (!Capacitor.isNativePlatform()) {
    return sourceUri;
  }

  const path = toFileUrl(sourceUri);
  let albumIdentifier: string | undefined;

  try {
    const { albums } = await Media.getAlbums();
    albumIdentifier = albums.find((a) => a.name === ALBUM_NAME)?.identifier;
  } catch {
    // Creating/saving can still work without a prior list on some devices.
  }

  if (!albumIdentifier) {
    try {
      await Media.createAlbum({ name: ALBUM_NAME });
      const { albums } = await Media.getAlbums();
      albumIdentifier = albums.find((a) => a.name === ALBUM_NAME)?.identifier;
    } catch (err) {
      console.warn('[Save] createAlbum failed; saving without album id', err);
    }
  }

  const result = await Media.saveVideo({
    path,
    ...(albumIdentifier ? { albumIdentifier } : {}),
  });

  return result.filePath || result.identifier || path;
}
