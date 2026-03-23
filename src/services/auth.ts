import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Session, User } from '../types';
import { api } from '../api/client';
import axios from 'axios';


function createSession(data:Session): Session {
  return {
    accessToken: data?.accessToken,
    refreshToken: data.refreshToken,
    expiresAt: data.expiresAt,
    user: data.user,
  };
}

export async function register(name: string, email: string, password: string): Promise<any> {
  try {
    const res = await api.post('/users/register', { name, email, password });
    if(res.status === 201){
      return res.data.message;
    }
  } catch (err:any) {
     if (err.response) {
      // Server responded with error status (4xx, 5xx)
      throw new Error(err.response.data?.message || 'Registration failed');
    } else if (err.request) {
      throw new Error('No response from server');
    } else {
      throw new Error(err.message || 'Something went wrong');
    }
  }
}

export async function login(email: string,password: string): Promise<Session> {

  try {
    const res = await api.post('/users/login', { email, password });
    const session = createSession(res.data);
    await AsyncStorage.setItem('LoggedInUser',JSON.stringify(res.data.user));
    await SecureStore.setItemAsync('UserSession',JSON.stringify(session));
    return session;
  } catch (err: any) {
    if (err.response) {
      // Backend returned error (e.g. 401, 400)
      throw new Error(
        err.response.data?.message || 'Invalid email or password'
      );
    } else if (err.request) {
      // No response (network/server down)
      throw new Error('No response from server');
    } else {
      // Other unexpected error
      throw new Error(err.message || 'Something went wrong');
    }
  }
}

export async function getSession(): Promise<Session | null> {
  const raw = await SecureStore.getItemAsync('UserSession');
  if (!raw) return null;
  return JSON.parse(raw) as Session;
}

export async function restoreSession(): Promise<Session | null> {
  const raw = await SecureStore.getItemAsync('UserSession');
  if (!raw) {
    return null;  
  }
  return JSON.parse(raw) as Session;
}

export async function refreshSession(current: Session): Promise<Session> {
  try {
    const userSession = await restoreSession();
    if (!userSession) {
      throw new Error('No session found');
    }
    console.log('userSession', userSession);
    const res = await axios.post('http://192.168.1.79:4000/api/users/renew-refresh-token', {
      refreshToken: userSession.refreshToken,
    });
    console.log('res', res);
    const next: Session = {
      ...current,
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      expiresAt: res.data.expiresAt,
    };
    await SecureStore.setItemAsync('UserSession', JSON.stringify(next));
    return next;

  } catch (err: any) {
    console.log('err', err);
    if (err.response) {
      // Backend error (e.g. invalid/expired refresh token)
      throw new Error(
        err.response.data?.message || 'Failed to refresh session'
      );
    } else if (err.request) {
      // No response from server
      throw new Error('No response from server');
    } else {
      // Other errors (including "No session found")
      throw new Error(err.message || 'Something went wrong');
    }
  }
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem('LoggedInUser');
  await SecureStore.deleteItemAsync('UserSession');
}

type SessionExpiredHandler = (() => void) | null;

let sessionExpiredHandler: SessionExpiredHandler = null;

export function setSessionExpiredHandler(handler: SessionExpiredHandler): void {
  sessionExpiredHandler = handler;
}

export function notifySessionExpired(): void {
  sessionExpiredHandler?.();
}

export async function updateProfile(
  current: Session,
  payload: { name: string; email: string }
): Promise<Session> {
  try {
    const body = {
      name: payload.name.trim(),
      email: payload.email.trim(),
    };

    const res = await api.put(`/users/profile/${current.user.id}`, body);
    const responseData = res.data;

    const serverUser =
      responseData?.data?.user ??
      responseData?.user ??
      responseData?.data ??
      {};

    const nextUser: User = {
      id: current.user.id,
      name: serverUser.name ?? body.name,
      email: serverUser.email ?? body.email,
    };

    const nextSession: Session = {
      ...current,
      user: nextUser,
    };

    await AsyncStorage.setItem('LoggedInUser', JSON.stringify(nextUser));
    await SecureStore.setItemAsync('UserSession', JSON.stringify(nextSession));
    return nextSession;
  } catch (err: any) {
    if (err.response) {
      throw new Error(err.response.data?.message || 'Failed to update profile');
    } else if (err.request) {
      throw new Error('No response from server');
    } else {
      throw new Error(err.message || 'Something went wrong');
    }
  }
}
