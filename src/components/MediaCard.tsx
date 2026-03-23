import React, { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { MediaItem } from '../types';

type Props = {
  item: MediaItem;
  onToggleFavorite: (id: string) => void;
  onPressMedia?: (item: MediaItem) => void;
};

function MediaCardComponent({ item, onToggleFavorite, onPressMedia }: Props) {
  return (
    <View style={styles.card}>
      <Pressable onPress={() => onPressMedia?.(item)}>
        <Image source={{ uri: item.file_url }} style={styles.image} />
      </Pressable>
      <Pressable style={styles.favoriteButton} onPress={() => onToggleFavorite(item.id)}>
        <Text style={[styles.heart, item.is_favourite && styles.heartActive]}>{item.is_favourite ? '♥' : '♡'}</Text>
      </Pressable>
    </View>
  );
}

export const MediaCard = memo(MediaCardComponent);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
  },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(17, 24, 39, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: {
    color: '#ffffff',
    fontSize: 18,
    lineHeight: 19,
  },
  heartActive: {
    color: '#ef4444',
  },
});
