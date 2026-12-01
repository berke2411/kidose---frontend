import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { KeyboardTypeOptions, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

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
  // Solo aplica a contraseñas: se oculta por defecto y el ojo la muestra.
  const [mostrar, setMostrar] = useState(false);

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
          keyboardType={teclado}
          autoCapitalize={mayusculas ? 'words' : 'none'}
          autoCorrect={false}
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
