import { buscarAutos, resolverFoto, textoContador, validarAutosImportados } from './collection.js';
import { abrirDB, borrarAuto, guardarAuto, importarAutos, obtenerTodos } from './database.js';
import { comprimirImagen } from './images.js';

let db;

/* ---------- 3. Variables de la UI ---------- */
const formulario   = document.getElementById('formulario');
const lista        = document.getElementById('lista-autos');
let autos          = [];   // array en memoria
let autoEditando   = null;
let fotoCapturada  = null;
let flujoCamara    = null;

/* ---------- 4. Mostrar lista ---------- */
function mostrarAutos(arr = buscarAutos(autos, document.getElementById('buscador').value)) {
  lista.innerHTML = '';
  arr.sort((a,b) => a.nombre.localeCompare(b.nombre));
  const consulta = document.getElementById('buscador').value;
  document.getElementById('contador-autos').textContent =
    textoContador(autos.length, arr.length, consulta);

  arr.forEach(auto => {
    const li = document.createElement('li');
    li.style.borderLeftColor = auto.color;

    const span = document.createElement('span');
    span.textContent = `${auto.nombre} – ${auto.modelo} (${auto.anio})`;

    const btnEdit = document.createElement('button'); btnEdit.textContent = '✏️';
    const btnDel  = document.createElement('button'); btnDel.textContent  = '❌';

    btnEdit.onclick = e => { e.stopPropagation(); editarAuto(auto); };
    btnDel .onclick = e => { e.stopPropagation(); eliminarAuto(auto); };
    li.onclick = () => mostrarDetalle(auto);

    li.append(span, btnEdit, btnDel);
    if (auto.foto) {
      const img = new Image();
      img.src = auto.foto; img.style.cssText = 'width:80px; margin-right:50px;';
      li.prepend(img);
    }
    lista.appendChild(li);
  });
}

/* ---------- 5. Agregar / modificar ---------- */
formulario.addEventListener('submit', async e => {
  e.preventDefault();

  try {
    const nombre = formulario.nombre.value.trim();
    const modelo = formulario.modelo.value.trim();
    const anio   = formulario.anio.value;
    const color  = formulario.color.value;
    const file   = fotoCapturada || formulario.foto.files[0];
    const fotoNueva = file ? await comprimirImagen(file) : null;
    const foto = resolverFoto(fotoNueva, autoEditando);

    const nuevo = { nombre, modelo, anio, color, foto };
    if (autoEditando) nuevo.id = autoEditando.id;
    await guardarAuto(db, nuevo);
    autoEditando = null;
    fotoCapturada = null;
    formulario.reset();
    await cargarYMostrar();
  } catch (error) {
    console.error('Error al guardar el auto:', error);
    alert(`No se pudo guardar el auto. ${error.message || error}`);
  }
});

const videoCamara = document.getElementById('video');
const contenedorCamara = document.getElementById('camera-container');

async function cerrarCamara() {
  if (flujoCamara) {
    flujoCamara.getTracks().forEach(track => track.stop());
    flujoCamara = null;
  }
  videoCamara.srcObject = null;
  contenedorCamara.hidden = true;
}

document.getElementById('abrir-camara').addEventListener('click', async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Para usar la cámara, abre la colección desde una dirección HTTPS en un navegador compatible.');
    return;
  }

  try {
    flujoCamara = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    });
    videoCamara.srcObject = flujoCamara;
    contenedorCamara.hidden = false;
    await videoCamara.play();
  } catch (error) {
    await cerrarCamara();
    alert(`No se pudo abrir la cámara. Revisa los permisos del navegador e inténtalo de nuevo. (${error.name})`);
  }
});

document.getElementById('capturar-foto').addEventListener('click', async () => {
  if (!videoCamara.videoWidth || !videoCamara.videoHeight) {
    alert('La cámara todavía se está iniciando. Inténtalo de nuevo en un momento.');
    return;
  }

  const canvas = document.getElementById('canvas');
  canvas.width = videoCamara.videoWidth;
  canvas.height = videoCamara.videoHeight;

  try {
    const contexto = canvas.getContext('2d');
    if (!contexto) throw new Error('No se pudo preparar la cámara.');
    contexto.drawImage(videoCamara, 0, 0);

    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!blob) throw new Error('No se pudo preparar la foto.');

    fotoCapturada = new File([blob], 'foto-hotwheels.jpg', { type: 'image/jpeg' });
    document.getElementById('foto').value = '';
    await cerrarCamara();
  } catch (error) {
    console.error('Error al capturar la foto:', error);
    alert(`No se pudo preparar la foto. ${error.message || error}`);
  }
});

document.getElementById('cancelar-camara').addEventListener('click', cerrarCamara);
document.getElementById('foto').addEventListener('change', () => {
  fotoCapturada = null;
});

/* ---------- 6. Eliminar ---------- */
async function eliminarAuto(auto) {
  const ok = confirm(`¿Eliminar "${auto.nombre} – ${auto.modelo}"?`);
  if (!ok) return;
  await borrarAuto(db, auto.id);
  await cargarYMostrar();
}

/* ---------- 7. Editar ---------- */
function editarAuto(auto) {
  autoEditando = auto;
  fotoCapturada = null;
  formulario.foto.value = '';
  formulario.nombre.value = auto.nombre;
  formulario.modelo.value = auto.modelo;
  formulario.anio.value   = auto.anio;
  formulario.color.value  = auto.color;
}

/* ---------- 8. Detalle modal ---------- */
function mostrarDetalle(auto) {
  const m = id => document.getElementById(id);
  m('modal-foto').src     = auto.foto || '';
  m('modal-nombre').textContent = auto.nombre;
  m('modal-modelo').textContent = auto.modelo;
  m('modal-anio').textContent   = auto.anio;
  m('modal-color').textContent  = auto.color;
  m('modal-detalle').style.display = 'flex';
}
window.cerrarModal = () =>
  document.getElementById('modal-detalle').style.display = 'none';

/* ---------- 9. Exportar / Importar ---------- */
document.getElementById('exportar').onclick = async () => {
  const todos = await obtenerTodos(db);
  const blob  = new Blob([JSON.stringify(todos, null, 2)], {type: 'application/json'});
  const url   = URL.createObjectURL(blob);
  const a     = document.createElement('a');
  a.href = url; a.download = 'coleccion_hotwheels.json'; a.click();
  URL.revokeObjectURL(url);
};
document.getElementById('importar').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const txt  = await file.text();
    const autosValidados = validarAutosImportados(JSON.parse(txt));
    const { importados, omitidos } = await importarAutos(db, autosValidados);
    alert(`🎉 Autos importados: ${importados}. IDs existentes omitidos: ${omitidos}.`);
    await cargarYMostrar();
  } catch (err) {
    console.error('Error al importar la colección:', err);
    alert(`⚠️ No se pudo importar la colección. ${err.message || err}`);
  } finally {
    e.target.value = '';
  }
});

/* ---------- 10. Buscador ---------- */
document.getElementById('buscador').addEventListener('input', e => {
  const filtrados = buscarAutos(autos, e.target.value);
  mostrarAutos(filtrados);
});

/* ---------- 11. Cargar todo y arrancar ---------- */
async function cargarYMostrar() {
  autos = await obtenerTodos(db);
  mostrarAutos();
}
window.addEventListener('DOMContentLoaded', async () => {
  db = await abrirDB();
  await cargarYMostrar();
});