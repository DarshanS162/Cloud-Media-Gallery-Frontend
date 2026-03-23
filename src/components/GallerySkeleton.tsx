import React from 'react';
import { StyleSheet, View } from 'react-native';

export function GallerySkeleton() {
  return (
    <View style={styles.container}>
      {Array.from({ length: 9 }).map((_, i) => (
        <View key={`s-${i}`} style={styles.box} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
  },
  box: {
    width: '31%',
    aspectRatio: 1,
    margin: '1%',
    backgroundColor: '#e9e9e9',
    borderRadius: 10,
  },
});
