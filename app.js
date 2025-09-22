const DB_NAME  = 'hotwheels-db';
const STORE    = 'autos';
let db;

/* ---------- 1. Abrir / crear base de datos ---------- */
async function abrirDB() {
  db = await idb.openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    }
  });
  /* Migración automática: localStorage → IndexedDB (una sola vez) */
  const yaMigrado = localStorage.getItem('migrado-a-indexeddb');
  if (!yaMigrado) {
    const viejos = JSON.parse(localStorage.getItem('autos') || '[]');
    if (viejos.length) {
      const tx = db.transaction(STORE, 'readwrite');
      await Promise.all(viejos.map(a => tx.store.add(a)));
      await tx.done;
      localStorage.removeItem('autos');               // liberamos espacio
      localStorage.setItem('migrado-a-indexeddb', '1');
      console.log(`✅ Migrados ${viejos.length} autos a IndexedDB`);
    }
  }
}

/* ---------- 2. CRUD básico ---------- */
async function guardarAuto(auto) {          // CREATE / UPDATE
  const tx = db.transaction(STORE, 'readwrite');
  if (auto.id) {  // update
    await tx.store.put(auto);
  } else {        // nuevo
    delete auto.id;
    auto.id = await tx.store.add(auto);
  }
  await tx.done;
  return auto.id;
}
async function borrarAuto(id) {             // DELETE
  const tx = db.transaction(STORE, 'readwrite');
  await tx.store.delete(id);
  await tx.done;
}
async function obtenerTodos() {             // READ
  const tx = db.transaction(STORE);
  return await tx.store.getAll();
}

/* ---------- 3. Variables de la UI ---------- */
const formulario   = document.getElementById('formulario');
const lista        = document.getElementById('lista-autos');
let autos          = [];   // array en memoria
let autoEditando   = null;

/* ---------- 4. Mostrar lista ---------- */
function mostrarAutos(arr = autos) {
  lista.innerHTML = '';
  arr.sort((a,b) => a.nombre.localeCompare(b.nombre));
  document.getElementById('contador-autos').textContent =
        `🏎️ Total de carritos: ${arr.length}`;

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

  const nombre = formulario.nombre.value.trim();
  const modelo = formulario.modelo.value.trim();
  const anio   = formulario.anio.value;
  const color  = formulario.color.value;
  const file   = formulario.foto.files[0];

  let foto = null;
  if (file) {
    foto = await comprimirImagen(file);
  }

  const nuevo = { nombre, modelo, anio, color, foto };
  if (autoEditando) {          // modificación
    nuevo.id = autoEditando.id;
    await guardarAuto(nuevo);
    autoEditando = null;
  } else {                     // alta
    await guardarAuto(nuevo);
  }
  formulario.reset();
  await cargarYMostrar();
});

async function comprimirImagen(file) {
  return new Promise(res => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = 640;
        canvas.width  = max;
        canvas.height = max;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, max, max);
        res(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------- 6. Eliminar ---------- */
async function eliminarAuto(auto) {
  const ok = confirm(`¿Eliminar "${auto.nombre} – ${auto.modelo}"?`);
  if (!ok) return;
  await borrarAuto(auto.id);
  await cargarYMostrar();
}

/* ---------- 7. Editar ---------- */
function editarAuto(auto) {
  autoEditando = auto;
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
  const todos = await obtenerTodos();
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
    const data = JSON.parse(txt);
    if (!Array.isArray(data)) throw 'Formato inválido';
    const tx = db.transaction(STORE, 'readwrite');
    await Promise.all(data.map(a => tx.store.add(a)));
    await tx.done;
    alert('🎉 Colección importada');
    await cargarYMostrar();
  } catch (err) {
    alert('⚠️ Error al importar: ' + err);
  }
});

/* ---------- 10. Buscador ---------- */
document.getElementById('buscador').addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  const filtrados = autos.filter(a =>
      a.nombre.toLowerCase().includes(q) ||
      a.modelo.toLowerCase().includes(q));
  mostrarAutos(filtrados);
});

/* ---------- 11. Cargar todo y arrancar ---------- */
async function cargarYMostrar() {
  autos = await obtenerTodos();
  mostrarAutos();
}
window.addEventListener('DOMContentLoaded', async () => {
  await abrirDB();
  await cargarYMostrar();
});