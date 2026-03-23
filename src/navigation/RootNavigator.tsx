import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useApp } from '../store/AppContext';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { GalleryScreen } from '../screens/GalleryScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MediaCaptureScreen } from '../screens/MediaCaptureScreen';
import { MediaPickerScreen } from '../screens/MediaPickerScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { AuthStackParamList, RootStackParamList, TabParamList } from './types';
import { FontAwesome } from '@expo/vector-icons';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function TabsNavigator() {
  const { isOnline } = useApp();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName: React.ComponentProps<typeof FontAwesome>['name'] = 'circle';

          if (route.name === 'Gallery') iconName = 'image';
          else if (route.name === 'Favorites') iconName = 'heart';
          else if (route.name === 'Profile') iconName = 'user';

          return <FontAwesome name={iconName} size={size} color={color} />;
        },
        headerRight: () => (
          <View style={{ marginRight: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <FontAwesome
              name="globe"
              size={18}
              color={isOnline ? '#16a34a' : '#dc2626'}
            />
            <Text style={{ color: isOnline ? '#16a34a' : '#dc2626', fontWeight: '700' }}>
              {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        ),
        tabBarActiveTintColor: '#3952ce',
        tabBarInactiveTintColor: 'gray',
      })}
    >
      <Tab.Screen name="Gallery" component={GalleryScreen} />
      <Tab.Screen name="Favorites" component={FavoritesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function AppNavigator() {
  return (
    <RootStack.Navigator>
      <RootStack.Screen name="Tabs" component={TabsNavigator} options={{ headerShown: false }} />
      <RootStack.Screen name="CaptureMedia" component={MediaCaptureScreen} options={{ title: 'Capture media' }} />
      <RootStack.Screen name="PickMedia" component={MediaPickerScreen} options={{ title: 'Select media' }} />
    </RootStack.Navigator>
  );
}

export function RootNavigator() {
  const { session, booting } = useApp();

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
        <Text>Loading session...</Text>
      </View>
    );
  }

  return session ? <AppNavigator /> : <AuthNavigator />;
}
