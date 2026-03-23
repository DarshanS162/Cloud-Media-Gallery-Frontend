import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { MediaCard } from '../components/MediaCard';
import { MediaPreviewModal } from '../components/MediaPreviewModal';
import { useApp } from '../store/AppContext';
import { MediaItem } from '../types';

export function FavoritesScreen() {
  const { gallery, toggleFavorite } = useApp();
  const [activeTab, setActiveTab] = useState<'image' | 'video'>('image');
  const [previewMedia, setPreviewMedia] = useState<MediaItem | null>(null);
  const favorites = useMemo(() => gallery.filter((item) => item.is_favourite), [gallery]);
  const imageFavorites = useMemo(
    () => favorites.filter((item) => item.media_type === 'image'),
    [favorites]
  );
  const videoFavorites = useMemo(
    () => favorites.filter((item) => item.media_type === 'video'),
    [favorites]
  );
  const filteredFavorites = activeTab === 'image' ? imageFavorites : videoFavorites;

  if (!favorites.length) {
    return (
      <View style={styles.center}>
        <Text>No favorites yet</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topTabsWrap}>
        <View style={styles.topTabs}>
          <Pressable
            style={[styles.topTab, activeTab === 'image' && styles.topTabActive]}
            onPress={() => setActiveTab('image')}
          >
            <Text style={[styles.topTabText, activeTab === 'image' && styles.topTabTextActive]}>
              Images ({imageFavorites.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.topTab, activeTab === 'video' && styles.topTabActive]}
            onPress={() => setActiveTab('video')}
          >
            <Text style={[styles.topTabText, activeTab === 'video' && styles.topTabTextActive]}>
              Videos ({videoFavorites.length})
            </Text>
          </Pressable>
        </View>
      </View>
      <FlatList
        data={filteredFavorites}
        numColumns={3}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MediaCard item={item} onToggleFavorite={toggleFavorite} onPressMedia={(pressed) => setPreviewMedia(pressed)} />
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No favorite {activeTab === 'image' ? 'images' : 'videos'} yet
          </Text>
        }
      />
      <MediaPreviewModal visible={Boolean(previewMedia)} media={previewMedia} onClose={() => setPreviewMedia(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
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
  },
  topTabText: { color: '#334155', fontWeight: '700', fontSize: 14 },
  topTabTextActive: { color: '#fff' },
  emptyText: { textAlign: 'center', marginTop: 24, color: '#666' },
});
