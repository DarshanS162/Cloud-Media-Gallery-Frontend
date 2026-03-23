import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';

import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { GallerySkeleton } from '../components/GallerySkeleton';
import { MediaCard } from '../components/MediaCard';
import { MediaPreviewModal } from '../components/MediaPreviewModal';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { useApp } from '../store/AppContext';
import { MediaItem } from '../types';

type Props = BottomTabScreenProps<TabParamList, 'Gallery'>;

export function GalleryScreen({}: Props) {
  // FIX 1: Keep activeTab as purely local UI state — do NOT call setSelectedMediaType
  // on every tab switch, as that triggers a context re-render causing the tab blink.
  const [activeTab, setActiveTab] = useState<'image' | 'video'>('image');
  const [previewMedia, setPreviewMedia] = useState<MediaItem | null>(null);

  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    gallery,
    imageGallery,
    videoGallery,
    loading,
    error,
    refreshing,
    loadingMore,
    hasMore,
    loadInitial,
    refreshGallery,
    loadMore,
    toggleFavorite,
    isOnline,
    uploadMedia,
    uploadingMap,
    setSelectedMediaType,
  } = useApp();

  // FIX 2: Track whether we've done the first load so useFocusEffect doesn't
  // reset the list to empty every time you navigate back to this screen.
  const hasLoadedRef = useRef(false);
  const MAX_VIDEO_DURATION_MS = 60_000;
  const CIRCLE_SIZE = 42;
  const CIRCLE_STROKE = 4;
  const CIRCLE_RADIUS = (CIRCLE_SIZE - CIRCLE_STROKE) / 2;
  const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;
  
  useEffect(() => {
    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true;
      loadInitial().catch(() => {});
    }
  }, [loadInitial]);

  useFocusEffect(
    useCallback(() => {
      // Only re-fetch on focus if the gallery is actually empty (e.g. first mount
      // or after a logout). Skip if we already have data — avoids the empty flash.
      if (gallery.length === 0 && hasLoadedRef.current) {
        loadInitial().catch(() => {});
      }
    }, [gallery.length, loadInitial])
  );

  const validateAndUpload = async (
    asset: ImagePicker.ImagePickerAsset | undefined,
    uploadType: 'image' | 'video'
  ): Promise<boolean> => {
    if (!asset?.uri) return false;

    if (uploadType === 'video') {
      if (asset.type && asset.type !== 'video') {
        Alert.alert('Invalid file', 'Please select a video only.');
        return false;
      }
      if (typeof asset.duration === 'number' && asset.duration > MAX_VIDEO_DURATION_MS) {
        Alert.alert('Video too long', 'Please select a video up to 1 minute.');
        return false;
      }
    }

    try {
      await uploadMedia(asset.uri);
      return true;
    } catch (e) {
      console.log('uploadMedia error', e);
      Alert.alert('Upload failed', e instanceof Error ? e.message : 'Please try again.');
      return false;
    }
  };

  const uploadFromCamera = async (uploadType: 'image' | 'video') => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission denied', 'Camera access is required.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: uploadType === 'image',
      quality: 1,
      mediaTypes:
        uploadType === 'video'
          ? ImagePicker.MediaTypeOptions.Videos
          : ImagePicker.MediaTypeOptions.Images,
      videoMaxDuration: uploadType === 'video' ? 60 : undefined,
    });

    if (!result.canceled) {
      await validateAndUpload(result.assets[0], uploadType);
    }
  };

  const uploadFromGallery = async (uploadType: 'image' | 'video') => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission denied', 'Gallery access is required.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes:
        uploadType === 'video'
          ? ImagePicker.MediaTypeOptions.Videos
          : ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 20,
      quality: 1,
      videoMaxDuration: uploadType === 'video' ? 60 : undefined,
    });

    if (!result.canceled) {
      const assets = result.assets ?? [];
      if (!assets.length) return;

      let successCount = 0;
      for (const asset of assets) {
        const didUpload = await validateAndUpload(asset, uploadType);
        if (didUpload) successCount += 1;
      }

      if (successCount > 1) {
        Alert.alert('Upload complete', `${successCount} ${uploadType}s uploaded successfully.`);
      }
    }
  };

  const handleUpload = async () => {
    Keyboard.dismiss();
    await new Promise((res) => setTimeout(res, 100));
    const uploadType = activeTab === 'video' ? 'video' : 'image';
    Alert.alert(
      uploadType === 'video' ? 'Select Video Source' : 'Select Image Source',
      'Choose an option',
      [
        {
          text: 'Camera',
          onPress: async () => uploadFromCamera(uploadType),
        },
        {
          text: 'Gallery',
          onPress: async () => uploadFromGallery(uploadType),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const images = imageGallery;
  const videos = videoGallery;
  const uploadingEntries = useMemo(() => Object.entries(uploadingMap), [uploadingMap]);
  const filteredList = useMemo(
    () => (activeTab === 'image' ? images : videos),
    [activeTab, images, videos]
  );

  const renderItem = useCallback(
    ({ item }: { item: MediaItem }) => (
      <MediaCard
        item={item}
        onToggleFavorite={toggleFavorite}
        onPressMedia={(pressed) => setPreviewMedia(pressed)}
      />
    ),
    [toggleFavorite]
  );

  // FIX 3: Only show the full-screen skeleton on the very first load when the
  // gallery is truly empty. After data is present, let the list render normally
  // (pull-to-refresh spinner handles subsequent refreshes).
  if (loading && gallery.length === 0) {
    return <GallerySkeleton />;
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text>{error}</Text>
        <Button title="Retry" onPress={() => loadInitial()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topTabsWrap}>
        <View style={styles.topTabs}>
          {/* FIX 4: setSelectedMediaType is only called when a tab is actually
              different from the current one, preventing unnecessary re-renders. */}
          <Pressable
            style={[styles.topTab, activeTab === 'image' && styles.topTabActive]}
            onPress={() => {
              if (activeTab !== 'image') {
                setActiveTab('image');
                setSelectedMediaType('image');
              }
            }}
          >
            <Text style={[styles.topTabText, activeTab === 'image' && styles.topTabTextActive]}>
              Images ({images.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.topTab, activeTab === 'video' && styles.topTabActive]}
            onPress={() => {
              if (activeTab !== 'video') {
                setActiveTab('video');
                setSelectedMediaType('video');
              }
            }}
          >
            <Text style={[styles.topTabText, activeTab === 'video' && styles.topTabTextActive]}>
              Videos ({videos.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {!isOnline && (
        <Text style={styles.offline}>Offline mode: uploads are disabled</Text>
      )}

      <FlatList
        data={filteredList}
        renderItem={renderItem}
        numColumns={2}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshGallery} />}
        removeClippedSubviews
        initialNumToRender={18}
        maxToRenderPerBatch={24}
        windowSize={7}
        contentContainerStyle={{ paddingBottom: 120 }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No {activeTab === 'image' ? 'images' : 'videos'} yet
          </Text>
        }
        ListFooterComponent={
          <View style={styles.paginationWrap}>
            {loadingMore ? (
              <ActivityIndicator style={{ marginVertical: 12 }} />
            ) : hasMore ? (
              <Pressable style={styles.loadMoreBtn} onPress={loadMore} disabled={loading}>
                <Text style={styles.loadMoreText}>{loading ? 'Loading...' : 'Load More'}</Text>
              </Pressable>
            ) : (
              <Text style={styles.footer}>No more items</Text>
            )}
          </View>
        }
      />

      {uploadingEntries.length > 0 ? (
        <View style={styles.uploadOverlayCenter}>
          <View style={styles.uploadPanel}>
            {uploadingEntries.map(([uri, progress]) => {
              const pct = Math.round((progress ?? 0) * 100);
              const fileName = uri.split('/').pop() || 'Uploading file';
              const strokeDashoffset =
                CIRCLE_CIRCUMFERENCE - (Math.min(100, Math.max(0, pct)) / 100) * CIRCLE_CIRCUMFERENCE;
              return (
                <View key={uri} style={styles.progressItem}>
                  <View style={styles.progressMainRow}>
                    <View style={styles.circularWrap}>
                      <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE} style={styles.circularSvg}>
                        <Circle
                          cx={CIRCLE_SIZE / 2}
                          cy={CIRCLE_SIZE / 2}
                          r={CIRCLE_RADIUS}
                          stroke="rgba(255,255,255,0.22)"
                          strokeWidth={CIRCLE_STROKE}
                          fill="transparent"
                        />
                        <Circle
                          cx={CIRCLE_SIZE / 2}
                          cy={CIRCLE_SIZE / 2}
                          r={CIRCLE_RADIUS}
                          stroke="#60a5fa"
                          strokeWidth={CIRCLE_STROKE}
                          fill="transparent"
                          strokeDasharray={CIRCLE_CIRCUMFERENCE}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          rotation="-90"
                          originX={CIRCLE_SIZE / 2}
                          originY={CIRCLE_SIZE / 2}
                        />
                      </Svg>
                      <Text style={styles.circularText}>{pct}%</Text>
                    </View>
                    <View style={styles.progressMeta}>
                      {/* <Text numberOfLines={1} style={styles.progressName}>
                        {fileName}
                      </Text> */}
                      <Text style={styles.progressText}>Uploading...</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
      <View style={styles.fabWrap}>
        <Pressable style={[styles.fab, styles.fabPrimary]} onPress={handleUpload}>
          <Text style={styles.fabText}>
            + Upload {activeTab === 'video' ? 'Video' : 'Image'}
          </Text>
        </Pressable>
      </View>

      <MediaPreviewModal
        visible={Boolean(previewMedia)}
        media={previewMedia}
        onClose={() => setPreviewMedia(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  topTabsWrap: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: '#fff',
  },
  topTabs: {
    flexDirection: 'row',
    gap: 8,
    padding: 4,
    borderRadius: 14,
    backgroundColor: '#eef2ff',
  },
  topTab: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  topTabActive: {
    backgroundColor: '#2563eb',
    shadowColor: '#1d4ed8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  topTabText: { color: '#334155', fontWeight: '700', fontSize: 14 },
  topTabTextActive: { color: '#fff' },
  offline: { textAlign: 'center', color: '#b91c1c', marginBottom: 6, fontWeight: '600' },
  footer: { textAlign: 'center', color: '#666', paddingVertical: 12 },
  emptyText: { textAlign: 'center', marginTop: 24, color: '#666' },
  paginationWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  loadMoreBtn: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  loadMoreText: { color: '#fff', fontWeight: '700' },
  fabWrap: { position: 'absolute', right: 16, bottom: 20, gap: 10 },
  uploadPanel: {
    width: 240,
    borderRadius: 12,
    backgroundColor: 'rgba(17,24,39,0.92)',
    padding: 10,
    gap: 8,
  },
  progressItem: { gap: 6 },
  uploadOverlayCenter: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  progressMainRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  circularWrap: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  circularSvg: { position: 'absolute' },
  circularText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  progressMeta: { flex: 1, gap: 3 },
  progressName: { color: '#fff', fontSize: 12, maxWidth: 170 },
  progressText: { color: '#e5e7eb', fontSize: 11 },
  fab: { borderRadius: 26, paddingVertical: 12, paddingHorizontal: 16, elevation: 2 },
  fabPrimary: { backgroundColor: '#3D5AFE' },
  fabSecondary: { backgroundColor: '#111827' },
  fabText: { color: '#fff', fontWeight: '700' },
});