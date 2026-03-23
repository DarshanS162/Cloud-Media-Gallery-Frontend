import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useRef, useState } from 'react';
import {
  Alert,
  Button,
  Image,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { useApp } from '../store/AppContext';
import { MediaType } from '../types';

function CapturePreviewVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} style={{ flex: 1 }} nativeControls contentFit="contain" />;
}

export function MediaCaptureScreen() {
  const cameraRef = useRef<CameraView | null>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturedType, setCapturedType] = useState<MediaType>('image');
  const [recording, setRecording] = useState(false);
  const { uploadMedia, uploadingMap } = useApp();

  const insets = useSafeAreaInsets();

  const askMediaPermission = async () => {
    const media = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return media.status === 'granted';
  };

  const capturePhoto = async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync();
    if (photo?.uri) {
      setCapturedType('image');
      setCapturedUri(photo.uri);
    }
  };

  const toggleVideo = async () => {
    if (!cameraRef.current) return;

    if (!recording) {
      setRecording(true);
      try {
        const video = await cameraRef.current.recordAsync({ maxDuration: 20 });
        if (video?.uri) {
          setCapturedType('video');
          setCapturedUri(video.uri);
        }
      } finally {
        setRecording(false);
      }
    } else {
      cameraRef.current.stopRecording();
      setRecording(false);
    }
  };

  const upload = async () => {
    if (!capturedUri) return;

    try {
      const granted = await askMediaPermission();
      if (!granted) {
        Alert.alert('Permission needed', 'Please grant media library permission.');
        return;
      }

      await uploadMedia(capturedUri);
      Alert.alert('Uploaded', 'Media uploaded successfully');
      setCapturedUri(null);
    } catch (e) {
      Alert.alert('Upload failed', e instanceof Error ? e.message : 'Try again');
    }
  };

  if (!cameraPermission?.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <Text>Camera permission is required</Text>
        <Button title="Grant camera permission" onPress={requestCameraPermission} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', }}>
      {/* Camera / Preview */}
      {!capturedUri ? (
        <CameraView
          ref={(ref) => {cameraRef.current = ref;}}
          style={{ flex: 1}}
          facing="back"
        />
      ) : capturedType === 'image' ? (
        <Image source={{ uri: capturedUri }} style={{ flex: 1 }} resizeMode="contain" />
      ) : (
        <CapturePreviewVideo uri={capturedUri} />
      )}

      {/* Bottom Controls */}
      <View
        style={[
          styles.actions,
          { paddingBottom: insets.bottom + 12 }, 
        ]}
      >
        {!capturedUri ? (
          <>
            <TouchableOpacity style={styles.button} onPress={capturePhoto}>
              <Text style={styles.buttonText}>Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.button} onPress={toggleVideo}>
              <Text style={styles.buttonText}>
                {recording ? 'Stop' : 'Video'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.button} onPress={() => setCapturedUri(null)}>
              <Text style={styles.buttonText}>Retake</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.button}
              onPress={upload}
              disabled={uploadingMap[capturedUri] !== undefined}
            >
              <Text style={styles.buttonText}>
                {uploadingMap[capturedUri] !== undefined
                  ? `Uploading ${Math.round(uploadingMap[capturedUri] * 100)}%`
                  : 'Upload'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  actions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    backgroundColor: 'rgba(0,0,0,0.5)', 
  },

  button: {
    backgroundColor: '#2196F3',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },

  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});