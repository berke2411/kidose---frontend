import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// El token es la credencial de la sesión: en el celular se guarda cifrado por el sistema
// (Keychain en iOS, Keystore en Android). SecureStore no existe en la web, ahí queda en el navegador.
const CLAVE_TOKEN = 'token';
const enWeb = Platform.OS === 'web';

export function leerToken() {
  return enWeb ? AsyncStorage.getItem(CLAVE_TOKEN) : SecureStore.getItemAsync(CLAVE_TOKEN);
}

export function guardarToken(token: string) {
  return enWeb ? AsyncStorage.setItem(CLAVE_TOKEN, token) : SecureStore.setItemAsync(CLAVE_TOKEN, token);
}

export function borrarToken() {
  return enWeb ? AsyncStorage.removeItem(CLAVE_TOKEN) : SecureStore.deleteItemAsync(CLAVE_TOKEN);
}
