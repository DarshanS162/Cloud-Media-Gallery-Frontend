import { MediaItem } from '../types';
import FormData from 'form-data';
import { api } from '../api/client';
import mime from 'mime';

function inferMediaType(input?: string): 'image' | 'video' {
  const value = (input ?? '').toLowerCase();
  if (value.includes('video')) return 'video';
  if (value.includes('.mp4') || value.includes('.mov') || value.includes('.mkv') || value.includes('.webm')) {
    return 'video';
  }
  return 'image';
}

function normalizeMediaItem(raw: any, fallbackUri: string): MediaItem {
  const item = raw?.data ?? raw ?? {};
  const fileUrl = item.file_url ?? item.fileUrl ?? item.url ?? fallbackUri;
  const mediaType = (item.media_type ??
    item.mediaType ??
    inferMediaType(item.mimetype ?? item.mimeType ?? fileUrl)) as 'image' | 'video';

  return {
    id: String(item.id ?? item._id ?? Date.now()),
    file_url: String(fileUrl),
    media_type: mediaType,
    is_favourite: Boolean(item.is_favourite ?? item.isFavourite ?? false),
  };
}



export async function simulateUpload(
  fileUri: string,
  onProgress?: (value: number) => void
): Promise<MediaItem> {
  const filename = fileUri.split('/').pop() || `file-${Date.now()}`;
  const fileType = mime.getType(filename) || 'application/octet-stream';

  const form = new FormData();
  form.append('media', {
    uri: fileUri,
    name: filename,
    type: fileType,
  } as any);

  console.log('Uploading file:', { fileUri, filename, fileType });

  try {
    const res = await api.post('/media/upload', form, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (event) => {
        if (!onProgress || !event.total) return;
        const progress = Math.min(1, Math.max(0, event.loaded / event.total));
        onProgress(progress);
      },
    });

    const normalized = normalizeMediaItem(res.data, fileUri);
    console.log('Upload successful:', normalized);
    return normalized;
  } catch (error: any) {
    console.error('Upload failed:', error?.response?.data || error.message || error);
    throw error;
  }
}


export async function makeFavorite(id: string, favorite: boolean): Promise<void> {
  try {
     await api.patch(`media/make-favourite/${id}`, { isFavourite:favorite });
  } catch (error: any) {
    console.error('Failed to update favorite status:', error?.response?.data || error.message || error);
    throw error;
  }
}