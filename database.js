const DB_NAME = 'hotwheels-db';
const STORE = 'autos';

export function omitirIdsExistentes(autos, idsExistentes) {
  const ids = new Set(idsExistentes);
  const nuevos = [];
  let omitidos = 0;

  for (const auto of autos) {
    if (ids.has(auto.id)) {
      omitidos += 1;
      continue;
    }
    ids.add(auto.id);
    nuevos.push(auto);
  }

  return { nuevos, omitidos };
}

export async function abrirDB() {
  const db = await window.idb.openDB(DB_NAME, 1, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE)) {
        database.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    }
  });

  const yaMigrado = localStorage.getItem('migrado-a-indexeddb');
  if (!yaMigrado) {
    const viejos = JSON.parse(localStorage.getItem('autos') || '[]');
    if (viejos.length) {
      const tx = db.transaction(STORE, 'readwrite');
      await Promise.all(viejos.map(auto => tx.store.add(auto)));
      await tx.done;
      localStorage.removeItem('autos');
      console.log(`✅ Migrados ${viejos.length} autos a IndexedDB`);
    }
    localStorage.setItem('migrado-a-indexeddb', '1');
  }

  return db;
}

export async function guardarAuto(db, auto) {
  const tx = db.transaction(STORE, 'readwrite');
  const id = auto.id
    ? await tx.store.put(auto)
    : await tx.store.add(auto);
  await tx.done;
  return id;
}

export async function borrarAuto(db, id) {
  const tx = db.transaction(STORE, 'readwrite');
  await tx.store.delete(id);
  await tx.done;
}

export async function obtenerTodos(db) {
  const tx = db.transaction(STORE);
  return tx.store.getAll();
}

export async function importarAutos(db, autos) {
  const tx = db.transaction(STORE, 'readwrite');
  const idsExistentes = await tx.store.getAllKeys();
  const { nuevos, omitidos } = omitirIdsExistentes(autos, idsExistentes);
  await Promise.all(nuevos.map(auto => tx.store.add(auto)));
  await tx.done;
  return { importados: nuevos.length, omitidos };
}
