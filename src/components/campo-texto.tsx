import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { AppState, KeyboardTypeOptions, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { COLORES } from '@/constants/colores';
import { FUENTES } from '@/constants/tipografia';

type Props = {
  etiqueta: string;
  placeholder: string;
  value: string;
  onChangeText: (texto: string) => void;
  esContrasena?: boolean;
  teclado?: KeyboardTypeOptions;
  mayusculas?: boolean;
  error?: string;
  mensaje?: string;
};

export function CampoTexto({
  etiqueta,
  placeholder,
  value,
  onChangeText,
  esContrasena = false,
  teclado = 'default',
  mayusculas = false,
  error,
  mensaje,
}: Props) {
  // Solo para contraseñas: arranca oculta y el ojo la muestra mientras el usuario quiera.
  const [mostrar, setMostrar] = useState(false);
  const contrasenaVisible = esContrasena && mostrar;

  // Si la app pasa a segundo plano se vuelve a ocultar, para que no quede a la vista
  // en la captura que el sistema muestra en las apps recientes.
  useEffect(() => {
    if (!esContrasena) return;
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') setMostrar(false);
    });
    return () => suscripcion.remove();
  }, [esContrasena]);

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View>
        <TextInput
          style={[styles.input, esContrasena && styles.inputConOjo, error ? styles.inputConError : null]}
          placeholder={placeholder}
          placeholderTextColor={COLORES.grisIconoInactivo}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={esContrasena && !mostrar}
          // Con la contraseña visible, en Android este teclado no sugiere ni aprende lo que se escribe.
          keyboardType={contrasenaVisible ? 'visible-password' : teclado}
          autoCapitalize={mayusculas ? 'words' : 'none'}
          autoCorrect={false}
          spellCheck={false}
        />
        {esContrasena && (
          <Pressable
            style={styles.botonOjo}
            onPress={() => setMostrar(!mostrar)}
            accessibilityRole="button"
            accessibilityLabel={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
            <Ionicons name={mostrar ? 'eye-off-outline' : 'eye-outline'} size={22} color={COLORES.gris} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : mensaje ? (
        <Text style={styles.mensaje}>{mensaje}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: 6,
  },
  etiqueta: {
    fontSize: 11,
    fontFamily: FUENTES.seminegrita,
    letterSpacing: 1.3,
    color: COLORES.gris,
  },
  input: {
    height: 52,
    borderWidth: 1.5,
    borderColor: COLORES.borde,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: FUENTES.normal,
    color: COLORES.texto,
    backgroundColor: COLORES.blanco,
  },
  inputConOjo: {
    paddingRight: 52,
  },
  botonOjo: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputConError: {
    borderColor: COLORES.rojoAcento,
  },
  error: {
    fontSize: 12,
    fontFamily: FUENTES.normal,
    color: COLORES.rojoAcento,
  },
  mensaje: {
    fontSize: 12,
    fontFamily: FUENTES.normal,
    color: COLORES.gris,
  },
});
