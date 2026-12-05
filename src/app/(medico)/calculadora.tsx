import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AvisosLibro } from '@/components/avisos-libro';
import { Boton } from '@/components/boton';
import { CampoPeso } from '@/components/campo-peso';
import { Encabezado } from '@/components/encabezado';
import { ModalInfoMedicamento } from '@/components/modal-info-medicamento';
import { TarjetaGeneral } from '@/components/tarjeta-general';
import { TarjetaLibro } from '@/components/tarjeta-libro';
import { COLORES } from '@/constants/colores';
import { FUENTES } from '@/constants/tipografia';
import { useSesion } from '@/context/sesion';
import { FichaGeneral, IndiceFichas, IndiceLibro, ItemLibro, Medicamento, SeccionLibro } from '@/data/tipos';
import { obtenerCategoriasLibro, obtenerFicha, obtenerIndiceFichas, obtenerSeccionLibro } from '@/services/api';
import { useAlergenos } from '@/services/alergenos';
import { usePesosLibro } from '@/services/pesos-libro';
import { buscarAlergia } from '@/utils/alergias';
import { formatearNumero } from '@/utils/calcular-dosis';
import { normalizarPeso, pesoAnterior, pesoSiguiente } from '@/utils/peso';

function aMedicamento(item: ItemLibro): Medicamento {
  return {
    id: item.medicamentoId,
    nombre: item.nombre,
    principioActivo: item.principioActivo,
    viaCima: item.viaCima,
    via: item.via,
    esCritico: item.esCritico,
  };
}

export default function CalculadoraScreen() {
  const { pacienteEscaneado, dosisSuministradas, suministrarDosis, actualizarPeso } = useSesion();
  const { pesos, edadPeso, avisos, error: errorPesos, reintentar: reintentarPesos } = usePesosLibro();
  const { alergenos } = useAlergenos();
  const [pesoManual, setPesoManual] = useState(14);
  const [vista, setVista] = useState<'tabla' | 'otras'>('tabla');
  const [categorias, setCategorias] = useState<IndiceLibro[] | null>(null);
  const [indiceFichas, setIndiceFichas] = useState<IndiceFichas | null>(null);
  const [seccion, setSeccion] = useState<SeccionLibro | null>(null);
  const [ficha, setFicha] = useState<FichaGeneral | null>(null);
  const [errorCarga, setErrorCarga] = useState('');
  const [reintento, setReintento] = useState(0);
  const [claveElegida, setClaveElegida] = useState<string | null>(null);
  const [medicamentoInfo, setMedicamentoInfo] = useState<Medicamento | null>(null);

  const pesoElegido = pacienteEscaneado ? pacienteEscaneado.pesoKg : pesoManual;
  const peso = pesos === null ? null : (normalizarPeso(pesos, pesoElegido) ?? pesos[0]);

  // Índice de la vista actual (solo nombres) y sección abierta: la elegida o la primera.
  const indice = vista === 'tabla' ? (categorias ?? []) : (indiceFichas?.fichas ?? []);
  const claveActiva =
    vista === 'otras' && claveElegida === 'referencias'
      ? 'referencias'
      : (indice.find((otra) => otra.clave === claveElegida) ?? indice[0])?.clave;

  // 1) Los dos índices se piden una sola vez, en paralelo.
  useEffect(() => {
    let cancelado = false;
    Promise.all([obtenerCategoriasLibro(), obtenerIndiceFichas()])
      .then(([nuevasCategorias, nuevoIndiceFichas]) => {
        if (cancelado) return;
        setCategorias(nuevasCategorias);
        setIndiceFichas(nuevoIndiceFichas);
      })
      .catch((error) => {
        if (!cancelado) setErrorCarga(error instanceof Error ? error.message : 'No se pudo cargar el libro.');
      });
    return () => {
      cancelado = true;
    };
  }, [reintento]);

  // 2) Solo se pide la sección abierta, para el peso actual.
  useEffect(() => {
    if (peso === null || claveActiva === undefined || claveActiva === 'referencias') return;
    let cancelado = false;
    const pedido =
      vista === 'tabla'
        ? obtenerSeccionLibro(claveActiva, peso).then((nueva) => {
            if (!cancelado) setSeccion(nueva);
          })
        : obtenerFicha(claveActiva, peso).then((nueva) => {
            if (!cancelado) setFicha(nueva);
          });
    pedido
      .then(() => {
        if (!cancelado) setErrorCarga('');
      })
      .catch((error) => {
        if (!cancelado) setErrorCarga(error instanceof Error ? error.message : 'No se pudo cargar el libro.');
      });
    return () => {
      cancelado = true;
    };
  }, [peso, vista, claveActiva, reintento]);

  function cambiarPeso(nuevoPeso: number) {
    if (pacienteEscaneado) {
      actualizarPeso(nuevoPeso);
    } else {
      setPesoManual(nuevoPeso);
    }
  }

  function ajustarPeso(nuevoPeso: number) {
    Keyboard.dismiss();
    cambiarPeso(nuevoPeso);
  }

  // Lo que llegó solo se muestra si corresponde a la sección y al peso actuales.
  const seccionLista = seccion !== null && seccion.clave === claveActiva && seccion.peso === peso;
  const fichaLista = ficha !== null && ficha.clave === claveActiva && ficha.peso === peso;
  const cargando =
    claveActiva !== 'referencias' && (peso === null || claveActiva === undefined || (vista === 'tabla' ? !seccionLista : !fichaLista));

  return (
    <View style={styles.pantalla}>
      <Encabezado etiqueta="CALCULADORA">
        <View style={styles.tarjetaPeso}>
          <Text style={styles.etiquetaPeso}>
            {pacienteEscaneado ? `PESO DE ${pacienteEscaneado.nombre.toUpperCase()}` : 'PESO DEL PACIENTE'}
          </Text>

          {pesos !== null && peso !== null ? (
            <View style={styles.filaPeso}>
              <Pressable style={styles.botonPeso} onPress={() => ajustarPeso(pesoAnterior(pesos, peso))}>
                <Ionicons name="remove" size={28} color={COLORES.blanco} />
              </Pressable>

              <View style={styles.valorPeso}>
                <CampoPeso valor={peso} pesos={pesos} onCambiar={cambiarPeso} estilo={styles.numeroPeso} />
                <Text style={styles.unidadPeso}>kg</Text>
              </View>

              <Pressable style={styles.botonPeso} onPress={() => ajustarPeso(pesoSiguiente(pesos, peso))}>
                <Ionicons name="add" size={28} color={COLORES.blanco} />
              </Pressable>
            </View>
          ) : (
            <Text style={styles.etiquetaPeso}>{errorPesos === '' ? 'Cargando pesos del libro…' : errorPesos}</Text>
          )}

          {!pacienteEscaneado && edadPeso.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filaEdades}>
              {edadPeso.map((item) => (
                <Pressable key={item.edad} style={styles.botonEdad} onPress={() => ajustarPeso(item.kg)}>
                  <Text style={styles.textoEdad}>{item.etiqueta}</Text>
                  <Text style={styles.kgEdad}>{item.texto} kg</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      </Encabezado>

      <View style={styles.selectorVista}>
        <Pressable style={[styles.opcionVista, vista === 'tabla' && styles.opcionVistaActiva]} onPress={() => setVista('tabla')}>
          <Text style={[styles.textoVista, vista === 'tabla' && styles.textoVistaActivo]}>Tabla por peso</Text>
        </Pressable>
        <Pressable style={[styles.opcionVista, vista === 'otras' && styles.opcionVistaActiva]} onPress={() => setVista('otras')}>
          <Text style={[styles.textoVista, vista === 'otras' && styles.textoVistaActivo]}>Otras indicaciones</Text>
        </Pressable>
      </View>

      <View style={styles.barraCategorias}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filaCategorias}>
          {indice.map((opcion) => {
            const estaActiva = opcion.clave === claveActiva;
            return (
              <Pressable
                key={opcion.clave}
                style={[styles.chipCategoria, estaActiva && styles.chipCategoriaActiva]}
                onPress={() => setClaveElegida(opcion.clave)}>
                <Text style={[styles.textoCategoria, estaActiva && styles.textoCategoriaActiva]}>{opcion.nombre}</Text>
              </Pressable>
            );
          })}
          {vista === 'otras' && indiceFichas !== null && (
            <Pressable
              style={[styles.chipCategoria, claveActiva === 'referencias' && styles.chipCategoriaActiva]}
              onPress={() => setClaveElegida('referencias')}>
              <Text style={[styles.textoCategoria, claveActiva === 'referencias' && styles.textoCategoriaActiva]}>Referencias</Text>
            </Pressable>
          )}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.listaDosis}>
        {cargando && errorCarga === '' && <ActivityIndicator color={COLORES.azulPrimario} style={styles.cargando} />}
        {errorCarga !== '' && (
          <View style={styles.errorCarga}>
            <Text style={styles.avisoTexto}>{errorCarga}</Text>
            <Boton
              texto="Reintentar"
              variante="secundario"
              onPress={() => {
                setErrorCarga('');
                reintentarPesos();
                setReintento(reintento + 1);
              }}
            />
          </View>
        )}

        {vista === 'tabla' &&
          seccionLista &&
          seccion.items.map((item) => (
            <TarjetaLibro
              key={item.medicamentoId}
              item={item}
              onMasInfo={() => setMedicamentoInfo(aMedicamento(item))}
              onSuministrar={pacienteEscaneado ? (cantidad) => suministrarDosis(item, cantidad) : undefined}
              alergia={pacienteEscaneado && alergenos ? buscarAlergia(pacienteEscaneado.alergias, alergenos, item) : null}
              vecesSuministrada={dosisSuministradas.filter((dosis) => dosis.medicamentoId === item.medicamentoId).length}
            />
          ))}
        {vista === 'tabla' && seccionLista && seccion.items.length === 0 && (
          <Text style={styles.nota}>El libro no trae indicaciones de esta sección para {formatearNumero(seccion.peso)} kg.</Text>
        )}
        {vista === 'tabla' && seccionLista && seccion.nota !== null && <Text style={styles.nota}>{seccion.nota}</Text>}

        {vista === 'otras' &&
          fichaLista &&
          ficha.items.map((item) => (
            <TarjetaGeneral
              key={item.nombre}
              item={item}
              alergia={pacienteEscaneado && alergenos ? buscarAlergia(pacienteEscaneado.alergias, alergenos, item) : null}
            />
          ))}

        {vista === 'otras' && indiceFichas !== null && claveActiva === 'referencias' && (
          <View style={styles.referencias}>
            <Text style={styles.tituloReferencia}>Fórmulas por edad</Text>
            {indiceFichas.formulas.map((formula) => (
              <Text key={formula.nombre} style={styles.textoReferencia}>
                {formula.nombre}: {formula.texto}
              </Text>
            ))}
            <Text style={styles.tituloReferencia}>Edad y peso aproximado</Text>
            {edadPeso.map((item) => (
              <Text key={item.edad} style={styles.textoReferencia}>
                {item.edad}: {item.texto} kg
              </Text>
            ))}
          </View>
        )}

        <AvisosLibro avisos={avisos} />
        <View style={styles.aviso}>
          <Text style={styles.avisoTexto}>
            Fuente única: Libro de Medicamentos en Emergencias Pediátricas: Latinoamérica. Los pesos son los de las tablas del
            libro ({peso !== null ? `${formatearNumero(peso)} kg` : '—'}). Verificá siempre la dosis con un segundo operador antes de
            administrar.
          </Text>
        </View>
      </ScrollView>

      <ModalInfoMedicamento medicamento={medicamentoInfo} onCerrar={() => setMedicamentoInfo(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },

  tarjetaPeso: {
    backgroundColor: COLORES.superficieSobreAzul,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  etiquetaPeso: {
    fontSize: 11,
    fontFamily: FUENTES.seminegrita,
    letterSpacing: 1.5,
    color: COLORES.azulTextoSobreAzul,
  },
  filaPeso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  botonPeso: {
    width: 52,
    height: 52,
    borderRadius: 13,
    backgroundColor: COLORES.botonSobreAzul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valorPeso: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
  },
  numeroPeso: {
    fontSize: 54,
    minWidth: 120,
    fontFamily: FUENTES.negrita,
    color: COLORES.blanco,
  },
  unidadPeso: {
    fontSize: 20,
    fontFamily: FUENTES.seminegrita,
    color: COLORES.azulTextoSobreAzul,
  },
  filaEdades: {
    gap: 7,
  },
  botonEdad: {
    minWidth: 64,
    height: 40,
    paddingHorizontal: 8,
    borderRadius: 9,
    backgroundColor: COLORES.superficieSobreAzul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoEdad: {
    fontSize: 12,
    fontFamily: FUENTES.seminegrita,
    color: COLORES.blanco,
  },
  kgEdad: {
    fontSize: 9,
    fontFamily: FUENTES.media,
    color: COLORES.azulTextoSobreAzul,
  },

  selectorVista: {
    flexDirection: 'row',
    backgroundColor: COLORES.divisor,
    borderRadius: 11,
    padding: 4,
    marginHorizontal: 16,
    marginTop: 12,
  },
  opcionVista: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opcionVistaActiva: {
    backgroundColor: COLORES.blanco,
  },
  textoVista: {
    fontSize: 14,
    fontFamily: FUENTES.seminegrita,
    color: COLORES.gris,
  },
  textoVistaActivo: {
    color: COLORES.azulPrimario,
  },

  barraCategorias: {
    backgroundColor: COLORES.blanco,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.divisor,
    paddingVertical: 10,
    marginTop: 12,
  },
  filaCategorias: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chipCategoria: {
    height: 38,
    paddingHorizontal: 15,
    borderRadius: 19,
    backgroundColor: COLORES.fondo,
    justifyContent: 'center',
  },
  chipCategoriaActiva: {
    backgroundColor: COLORES.azulPrimario,
  },
  textoCategoria: {
    fontSize: 14,
    fontFamily: FUENTES.seminegrita,
    color: COLORES.gris,
  },
  textoCategoriaActiva: {
    color: COLORES.blanco,
  },

  listaDosis: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  cargando: {
    marginVertical: 40,
  },
  errorCarga: {
    gap: 12,
  },
  nota: {
    fontSize: 12,
    fontFamily: FUENTES.normal,
    color: COLORES.gris,
  },
  referencias: {
    backgroundColor: COLORES.blanco,
    borderRadius: 14,
    padding: 16,
    gap: 6,
  },
  tituloReferencia: {
    marginTop: 6,
    fontSize: 15,
    fontFamily: FUENTES.negrita,
    color: COLORES.texto,
  },
  textoReferencia: {
    fontSize: 14,
    fontFamily: FUENTES.normal,
    color: COLORES.texto,
  },
  aviso: {
    backgroundColor: COLORES.azulSuave,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 15,
  },
  avisoTexto: {
    fontSize: 12,
    fontFamily: FUENTES.normal,
    lineHeight: 18,
    color: COLORES.azulPrimario,
  },
});
