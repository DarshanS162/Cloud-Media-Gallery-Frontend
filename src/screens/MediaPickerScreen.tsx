import * as ImagePicker from 'expo-image-picker';
import React, { useMemo, useState } from 'react';
import { Alert, Button, FlatList, Image, StyleSheet, Text, View } from 'react-native';

import { useApp } from '../store/AppContext';

export function MediaPickerScreen() {
  const { uploadMedia, uploadingMap, isOnline } = useApp();
  const [selected, setSelected] = useState<ImagePicker.ImagePickerAsset[]>([]);

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant media library permission.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      quality: 1,
      selectionLimit: 10,
    });
    if (!result.canceled) {
      setSelected(result.assets);
    }
  };

  const uploadSelected = async () => {
    try {
      for (const asset of selected) {
        if (!asset.uri) continue;
        await uploadMedia(asset.uri);
      }
      Alert.alert('Done', 'Selected media uploaded');
      setSelected([]);
    } catch (e) {
      Alert.alert('Upload failed', e instanceof Error ? e.message : 'Try again');
    }
  };

  const hasUploading = useMemo(
    () => selected.some((item) => item.uri && uploadingMap[item.uri] !== undefined),
    [selected, uploadingMap]
  );

  return (
    <View style={{ flex: 1, padding: 12 }}>
      <Button title="Pick images/videos" onPress={pick} />
      <View style={{ height: 10 }} />
      <Button
        title={hasUploading ? 'Uploading...' : 'Upload selected'}
        onPress={uploadSelected}
        disabled={!selected.length || hasUploading || !isOnline}
      />
      {!isOnline ? <Text style={styles.offline}>Offline: cannot upload now</Text> : null}
      <FlatList
        data={selected}
        keyExtractor={(item) => item.assetId ?? item.uri}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Image source={{ uri: item.uri }} style={styles.thumb} />
            <View>
              <Text numberOfLines={1} style={{ maxWidth: 220 }}>
                {item.fileName ?? item.uri.split('/').pop()}
              </Text>
              <Text>{item.type === 'video' ? 'Video' : 'Image'}</Text>
              {uploadingMap[item.uri] !== undefined ? (
                <Text>Uploading {Math.round(uploadingMap[item.uri] * 100)}%</Text>
              ) : null}
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={{ marginTop: 16 }}>No media selected</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  thumb: { width: 70, height: 70, borderRadius: 8, backgroundColor: '#ececec' },
  offline: { marginTop: 8, color: '#c00' },
});
