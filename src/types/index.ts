export type MediaType = 'image' | 'video';

export type MediaItem = {
  id: string;
  file_url: string;
  media_type: MediaType;
  is_favourite: boolean;
  // source: 'remote' | 'local';
};

export type User = {
  id: number;
  name: string;
  email: string;
};

export type Session = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: User;
};

export type UploadTask = {
  id: string;
  fileName: string;
  progress: number;
  status: 'idle' | 'uploading' | 'success' | 'error';
};
