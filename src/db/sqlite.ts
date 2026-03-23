import * as SQLite from 'expo-sqlite';
import { MediaItem } from '../types';


const db = SQLite.openDatabaseSync('media_gallery.db');

function inferMediaType(input?: string): 'image' | 'video' {
  const value = (input ?? '').toLowerCase();
  if (value.includes('video')) return 'video';
  if (value.includes('.mp4') || value.includes('.mov') || value.includes('.mkv') || value.includes('.webm')) {
    return 'video';
  }
  return 'image';
}

export function initDb() {
    db.execSync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS media (
        id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
        file_url TEXT NOT NULL,
        is_favourite INTEGER NOT NULL DEFAULT 0 CHECK (is_favourite IN (0, 1)),
        is_deleted INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_media_user_type ON media(user_id, media_type);
      CREATE INDEX IF NOT EXISTS idx_media_user_fav ON media(user_id, is_favourite);
    `);
  }
  

  export function upsertMediaBatch(userId: number, items: MediaItem[]) {
    if (!items.length) return;
    const now = Date.now();
    db.withTransactionSync(() => {
      for (const item of items) {
        const mediaType = item.media_type ?? inferMediaType(item.file_url);
        const fileUrl = item.file_url ?? '';
        if (!item?.id || !fileUrl) continue;

        db.runSync(
          `INSERT OR REPLACE INTO media
            (id, user_id, media_type, file_url, is_favourite, is_deleted, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            String(item.id),
            userId,
            mediaType,
            fileUrl,
            item.is_favourite ? 1 : 0,
            0,
            now,
          ]
        );
      }
    });
  }

  export function getCachedMedia(userId: number, mediaType?: 'image' | 'video'): MediaItem[] {
    const rows = mediaType
      ? db.getAllSync<any>(
          `SELECT id, file_url, media_type, is_favourite
           FROM media
           WHERE user_id = ? AND media_type = ? AND is_deleted = 0
           ORDER BY updated_at DESC`,
          [userId, mediaType]
        )
      : db.getAllSync<any>(
          `SELECT id, file_url, media_type, is_favourite
           FROM media
           WHERE user_id = ? AND is_deleted = 0
           ORDER BY updated_at DESC`,
          [userId]
        );
    return rows.map((r) => ({
      id: String(r.id),
      file_url: r.file_url,
      media_type: r.media_type,
      is_favourite: Boolean(r.is_favourite),
    }));
  }
  export function updateFavoriteInCache(mediaId: string, isFavourite: boolean) {
    db.runSync(
      `UPDATE media SET is_favourite = ?, updated_at = ? WHERE id = ?`,
      [isFavourite ? 1 : 0, Date.now(), mediaId]
    );
  }