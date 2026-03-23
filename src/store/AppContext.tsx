import NetInfo from '@react-native-community/netinfo';
import * as React from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import * as authService from '../services/auth';
import { fetchGalleryPage } from '../services/gallery';
import { makeFavorite, simulateUpload } from '../services/upload';
import { MediaItem, MediaType, Session } from '../types';
import { Alert } from 'react-native';
import { getCachedMedia, upsertMediaBatch, updateFavoriteInCache } from '../db/sqlite';

type AppContextValue = {
  booting: boolean;
  session: Session | null;
  isOnline: boolean;
  gallery: MediaItem[];
  imageGallery: MediaItem[];
  videoGallery: MediaItem[];
  selectedMediaType: string,
  setSelectedMediaType: (type: string) => void;
  loading: boolean;
  loadingMore: boolean;
  refreshing: boolean;
  hasMore: boolean;
  error: string | null;
  uploadingMap: Record<string, number>;
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshIfExpired: () => Promise<void>;
  loadInitial: () => Promise<void>;
  loadMore: () => Promise<void>;
  refreshGallery: () => Promise<void>;
  toggleFavorite: (id: string) => void;
  uploadMedia: (uri: string) => Promise<void>;
  updateProfile: (name: string, email: string) => Promise<void>;
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

function mergeUniqueById(current: MediaItem[], incoming: MediaItem[]) {
  const map = new Map<string, MediaItem>();
  for (const item of current) map.set(item.id, item);
  for (const item of incoming) map.set(item.id, item);
  return Array.from(map.values());
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [imageGallery, setImageGallery] = useState<MediaItem[]>([]);
  const [videoGallery, setVideoGallery] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMoreByType, setHasMoreByType] = useState<{ image: boolean; video: boolean }>({
    image: true,
    video: true,
  });
  const [pageByType, setPageByType] = useState<{ image: number; video: number }>({
    image: 0,
    video: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [uploadingMap, setUploadingMap] = useState<Record<string, number>>({});
  const [selectedMediaType, setSelectedMediaType] = useState('image');
  const mediaType = (selectedMediaType === 'video' ? 'video' : 'image') as MediaType;
  const hasMore = hasMoreByType[mediaType];
  const gallery = useMemo(
    () => mergeUniqueById(imageGallery, videoGallery),
    [imageGallery, videoGallery]
  );

  useEffect(() => {
    const sub = NetInfo.addEventListener((state) => {
      setIsOnline(Boolean(state.isConnected));
    });
    return () => sub();
  }, []);

  const clearAppStateForLogout = useCallback(() => {
    setSession(null);
    setImageGallery([]);
    setVideoGallery([]);
    setHasMoreByType({ image: true, video: true });
    setPageByType({ image: 0, video: 0 });
    setError(null);
  }, []);

  useEffect(() => {
    authService.setSessionExpiredHandler(clearAppStateForLogout);
    return () => {
      authService.setSessionExpiredHandler(null);
    };
  }, [clearAppStateForLogout]);

  const refreshIfExpired = useCallback(async () => {
    if (!session) return;
    if (Date.now() < session.expiresAt) return;
    const next = await authService.refreshSession(session);
    setSession(next);
  }, [session]);

  useEffect(() => {
    const id = setInterval(() => {
      refreshIfExpired().catch(() => { });
    }, 30000);
    return () => clearInterval(id);
  }, [refreshIfExpired]);

  useEffect(() => {
    authService
      .restoreSession()
      .then((restored) => setSession(restored))
      .finally(() => setBooting(false));
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const created = await authService.register(name, email, password);
    // setSession(created);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const created = await authService.login(email, password);
    setSession(created);
  }, []);

  const logout = useCallback(async () => {
    await authService.clearSession();
    clearAppStateForLogout();
  }, [clearAppStateForLogout]);

  const updateProfile = useCallback(
    async (name: string, email: string) => {
      if (!session) {
        throw new Error('No active session');
      }
      if (!isOnline) {
        throw new Error('Offline: profile update disabled');
      }
      const next = await authService.updateProfile(session, { name, email });
      setSession(next);
    },
    [session, isOnline]
  );



  const loadInitial = useCallback(async () => {
    if (!session?.user?.id) return;
    const userId = Number(session.user.id);
  
    setLoading(true);
    setError(null);
  
    try {
      // 1) show cached immediately for both media types
      const cachedImages = getCachedMedia(userId, 'image');
      const cachedVideos = getCachedMedia(userId, 'video');
      setImageGallery(cachedImages);
      setVideoGallery(cachedVideos);
  
      // 2) offline => only cached
      if (!isOnline) {
        setHasMoreByType({ image: false, video: false });
        return;
      }
  
      // 3) online fetch (both lists once, no refetch on tab switch)
      const [imagesRes, videosRes] = await Promise.all([
        fetchGalleryPage(userId, 'image', 0),
        fetchGalleryPage(userId, 'video', 0),
      ]);
      setImageGallery(mergeUniqueById([], imagesRes.items));
      setVideoGallery(mergeUniqueById([], videosRes.items));
      setHasMoreByType({ image: imagesRes.hasMore, video: videosRes.hasMore });
      setPageByType({ image: 1, video: 1 });
  
      // 4) cache update
      upsertMediaBatch(userId, [...imagesRes.items, ...videosRes.items] as MediaItem[]);
    } catch (e) {
      setError('Failed to load gallery');
    } finally {
      setLoading(false);
    }
  }, [session, isOnline]);
  
  // const loadMore = useCallback(async () => {
  //   if (loadingMore || loading || !hasMore) return;
  //   setLoadingMore(true);
  //   try {
  //     const userId = Number(session?.user.id);
  //     const res = await fetchGalleryPage(userId, selectedMediaType, page);
  //     setGallery((prev) => prev.concat(res.items));
  //     setHasMore(res.hasMore);
  //     setPage((prev) => prev + 1);
  //   } catch (e) {
  //     setError('Failed to load more');
  //   } finally {
  //     setLoadingMore(false);
  //   }
  // }, [hasMore, loading, loadingMore, page]);

  // const refreshGallery = useCallback(async () => {
  //   setRefreshing(true);
  //   try {
  //     const userId = Number(session?.user.id);
  //     const res = await fetchGalleryPage(userId, selectedMediaType, 0);
  //     setGallery(res.items);
  //     setHasMore(res.hasMore);
  //     setPage(1);
  //     setError(null);
  //   } catch (e) {
  //     setError('Failed to refresh');
  //   } finally {
  //     setRefreshing(false);
  //   }
  // }, [session]);

  const loadMore = useCallback(async () => {
    if (!isOnline) return; // no API paging offline
    if (loadingMore || loading || !hasMore) return;
  
    setLoadingMore(true);
    try {
      const userId = Number(session?.user.id);
      const nextPage = pageByType[mediaType];
      const res = await fetchGalleryPage(userId, mediaType, nextPage);

      if (mediaType === 'image') {
        setImageGallery((prev) => mergeUniqueById(prev, res.items));
      } else {
        setVideoGallery((prev) => mergeUniqueById(prev, res.items));
      }
      setHasMoreByType((prev) => ({ ...prev, [mediaType]: res.hasMore }));
      setPageByType((prev) => ({ ...prev, [mediaType]: prev[mediaType] + 1 }));
  
      // keep cache fresh
      upsertMediaBatch(userId, res.items);
    } catch (e) {
      setError('Failed to load more');
    } finally {
      setLoadingMore(false);
    }
  }, [isOnline, hasMore, loading, loadingMore, pageByType, mediaType, session]);
  
  const refreshGallery = useCallback(async () => {
    if (!session?.user?.id) return;
    const userId = Number(session.user.id);
  
    setRefreshing(true);
    try {
      // Offline: reload cache for both lists.
      if (!isOnline) {
        setImageGallery(getCachedMedia(userId, 'image'));
        setVideoGallery(getCachedMedia(userId, 'video'));
        setHasMoreByType({ image: false, video: false });
        setError(null);
        return;
      }
  
      // Online: fetch latest for both once.
      const [imagesRes, videosRes] = await Promise.all([
        fetchGalleryPage(userId, 'image', 0),
        fetchGalleryPage(userId, 'video', 0),
      ]);
      setImageGallery(mergeUniqueById([], imagesRes.items));
      setVideoGallery(mergeUniqueById([], videosRes.items));
      setHasMoreByType({ image: imagesRes.hasMore, video: videosRes.hasMore });
      setPageByType({ image: 1, video: 1 });
      setError(null);
  
      // Persist latest to SQLite
      upsertMediaBatch(userId, [...imagesRes.items, ...videosRes.items]);
    } catch (e) {
      setError('Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  }, [session, isOnline]);

  // const toggleFavorite = useCallback(async (id: string) => {
  //   setGallery((prevGallery) => {
  //     // Find the current item
  //     const item = prevGallery.find((i) => i.id === id);
  //     if (!item) return prevGallery;

  //     const newFavorite = !item.is_favourite;

  //     // Call API asynchronously (don'tr await inside setGallery)
  //     makeFavorite(id, newFavorite).catch(() => {
  //       // Rollback if API fails
  //       setGallery((rollbackGallery) =>
  //         rollbackGallery.map((i) =>
  //           i.id === id ? { ...i, is_favourite: item.is_favourite } : i
  //         )
  //       );
  //       alert('Failed to update favorite. Please try again.');
  //     });

  //     // Optimistic UI update
  //     return prevGallery.map((i) =>
  //       i.id === id ? { ...i, is_favourite: newFavorite } : i
  //     );
  //   });
  // }, []);


  const toggleFavorite = useCallback(async (id: string) => {
    if (!isOnline) {
      Alert.alert('Offline', 'You are offline. Favorite update is disabled.');
      return;
    }
  
    const updateFavoriteInLists = (nextValue: boolean) => {
      setImageGallery((prev) => prev.map((i) => (i.id === id ? { ...i, is_favourite: nextValue } : i)));
      setVideoGallery((prev) => prev.map((i) => (i.id === id ? { ...i, is_favourite: nextValue } : i)));
    };

    const currentItem = gallery.find((i) => i.id === id);
    if (!currentItem) return;
    const newFavorite = !currentItem.is_favourite;

    updateFavoriteInLists(newFavorite);

    makeFavorite(id, newFavorite)
      .then(() => {
        updateFavoriteInCache(id, newFavorite);
      })
      .catch(() => {
        updateFavoriteInLists(currentItem.is_favourite);
        Alert.alert('Failed', 'Failed to update favorite. Please try again.');
      });
  }, [isOnline, gallery]);

  
  const uploadMedia = useCallback(
    async (uri: string) => {
      if (!isOnline) {
        throw new Error('Offline: upload disabled');
      }

      if (uploadingMap[uri] !== undefined) {
        throw new Error('Duplicate upload prevented');
      }

      // Mark file as uploading (progress starts at 0)
      setUploadingMap((prev) => ({ ...prev, [uri]: 0 }));

      try {
        const created = await simulateUpload(uri, (progress) => {
          setUploadingMap((prev) => ({ ...prev, [uri]: progress }));
        });
        setUploadingMap((prev) => ({ ...prev, [uri]: 1 }));
        // Add uploaded media to gallery
        if (created.media_type === 'video') {
          setVideoGallery((prev) => mergeUniqueById([created], prev));
        } else {
          setImageGallery((prev) => mergeUniqueById([created], prev));
        }
        if (session?.user?.id) {
          upsertMediaBatch(Number(session.user.id), [created]);
        }
      } finally {
        // Remove file from uploading map
        setUploadingMap((prev) => {
          const next = { ...prev };
          delete next[uri];
          return next;
        });
      }
    },
    [isOnline, uploadingMap, session]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      booting,
      session,
      isOnline,
      gallery,
      imageGallery,
      videoGallery,
      loading,
      loadingMore,
      refreshing,
      hasMore,
      error,
      uploadingMap,
      register,
      login,
      logout,
      refreshIfExpired,
      loadInitial,
      loadMore,
      refreshGallery,
      toggleFavorite,
      uploadMedia,
      updateProfile,
      selectedMediaType,
      setSelectedMediaType
    }),
    [
      booting,
      session,
      isOnline,
      gallery,
      imageGallery,
      videoGallery,
      loading,
      loadingMore,
      refreshing,
      hasMore,
      error,
      uploadingMap,
      register,
      login,
      logout,
      refreshIfExpired,
      loadInitial,
      loadMore,
      refreshGallery,
      toggleFavorite,
      uploadMedia,
      updateProfile,
    ]
  );

  return React.createElement(AppContext.Provider, { value }, children);
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
