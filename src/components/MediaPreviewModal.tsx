import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

import { MediaItem } from '../types';

type Props = {
  visible: boolean;
  media: MediaItem | null;
  onClose: () => void;
};

function PreviewVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (videoPlayer) => {
    videoPlayer.play();
  });

  return <VideoView player={player} style={styles.media} nativeControls contentFit="contain" />;
}

export function MediaPreviewModal({ visible, media, onClose }: Props) {
  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose}>
      <View style={styles.container}>
        <Pressable style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
        {media ? (
          media.media_type === 'video' ? (
            <PreviewVideo uri={media.file_url} />
          ) : (
            <Image source={{ uri: media.file_url }} style={styles.media} resizeMode="contain" />
          )
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    top: 56,
    right: 20,
    zIndex: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  closeText: {
    color: '#fff',
    fontWeight: '700',
  },
});
