import { Contraindicaciones } from '@/data/tipos';

const URL_BASE = 'https://cima.aemps.es/cima/rest';

type MedicamentoCima = {
  nregistro: string;
  nombre: string;
  labtitular: string;
  vtm?: { nombre: string };
  viasAdministracion: { nombre: string }[];
  docs: { tipo: number; secc: boolean }[];
};

async function pedir(ruta: string) {
  const respuesta = await fetch(`${URL_BASE}/${ruta}`);
  if (!respuesta.ok) {
    throw new Error('CIMA respondió con error');
  }
  return respuesta;
}

function darFormato(texto: string) {
  const partes = texto.split('\u00a0');
  let resultado = partes[0];
  for (const parte of partes.slice(1)) {
    const separa = resultado.endsWith(' ') || parte.startsWith(' ') || parte === '';
    resultado += separa ? `\n${parte}` : ` ${parte}`;
  }

  return resultado
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => linea !== '' && linea !== '-')
    .join('\n');
}

// Convierte un código como "&#243;" o "&amp;" en su carácter
function decodificarEntidad(codigo: string) {
  let numero = -1;
  if (codigo.startsWith('#x')) numero = parseInt(codigo.slice(2), 16);
  else if (codigo.startsWith('#')) numero = parseInt(codigo.slice(1), 10);
  if (numero === 160) return ' '; // espacio duro: lo pasamos a espacio normal
  if (numero > 0) return String.fromCharCode(numero);
  if (codigo === 'amp') return '&';
  if (codigo === 'lt') return '<';
  if (codigo === 'gt') return '>';
  if (codigo === 'quot') return '"';
  return ' ';
}

// Saca las etiquetas HTML: cada <li> pasa a ser una línea con viñeta, cada <p> una línea
function htmlATexto(html: string) {
  let resultado = '';
  let i = 0;
  while (i < html.length) {
    if (html[i] === '<') {
      const fin = html.indexOf('>', i);
      if (fin === -1) break;
      const etiqueta = html.slice(i + 1, fin).split(' ')[0].toLowerCase();
      if (etiqueta === 'li') resultado += '\n• ';
      else if (etiqueta === '/p' || etiqueta === 'br' || etiqueta === '/ul') resultado += '\n';
      i = fin + 1;
    } else if (html[i] === '&') {
      const fin = html.indexOf(';', i);
      if (fin === -1 || fin - i > 8) {
        resultado += '&';
        i += 1;
      } else {
        resultado += decodificarEntidad(html.slice(i + 1, fin));
        i = fin + 1;
      }
    } else {
      resultado += html[i];
      i += 1;
    }
  }
  return resultado;
}

// CIMA a veces responde un JSON con HTML y a veces texto plano
function extraerTexto(respuesta: string) {
  if (respuesta.trimStart().startsWith('[')) {
    const secciones: { contenido: string }[] = JSON.parse(respuesta);
    return htmlATexto(secciones.map((s) => s.contenido).join('\n'));
  }
  return respuesta;
}

function palabrasOrdenadas(texto: string) {
  return texto.toLowerCase().split(' ').filter((palabra) => palabra !== '').sort().join(' ');
}

export async function buscarContraindicaciones(
  principioActivo: string,
  via: string
): Promise<Contraindicaciones | null> {
  const respuestaLista = await pedir(`medicamentos?practiv1=${encodeURIComponent(principioActivo)}&comerc=1`);
  const lista: { resultados: MedicamentoCima[] } = await respuestaLista.json();

  const producto = lista.resultados.find(
    (medicamento) =>
      palabrasOrdenadas(medicamento.vtm?.nombre ?? '') === palabrasOrdenadas(principioActivo) &&
      medicamento.viasAdministracion.some((v) => v.nombre.includes(via)) &&
      medicamento.docs.some((doc) => doc.tipo === 1 && doc.secc)
  );
  if (producto === undefined) return null;

  const respuesta = await pedir(`docSegmentado/contenido/1?nregistro=${producto.nregistro}&seccion=4.3`);
  const texto = darFormato(extraerTexto(await respuesta.text()));
  if (texto === '') return null;

  return { producto: producto.nombre, laboratorio: producto.labtitular, texto };
}
