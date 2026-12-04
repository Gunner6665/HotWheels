import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buscarAutos,
  resolverFoto,
  textoContador,
  validarAutosImportados
} from '../collection.js';

const autoValido = {
  id: 1,
  nombre: 'Twin Mill',
  modelo: 'Original',
  anio: '1969',
  color: '#ff0000',
  foto: null
};

test('valida una colección exportada y normaliza el año', () => {
  const [auto] = validarAutosImportados([autoValido]);
  assert.equal(auto.anio, '1969');
  assert.equal(auto.foto, null);
});

test('rechaza registros incompletos antes de importarlos', () => {
  assert.throws(() => validarAutosImportados([{ ...autoValido, nombre: ' ' }]), /nombre válido/);
  assert.throws(() => validarAutosImportados([{ ...autoValido, anio: 'desconocido' }]), /año válido/);
});

test('filtra por nombre o modelo sin alterar la colección original', () => {
  const autos = [autoValido, { ...autoValido, id: 2, nombre: 'Bone Shaker' }];
  const resultado = buscarAutos(autos, 'bone');

  assert.deepEqual(resultado.map(auto => auto.nombre), ['Bone Shaker']);
  assert.equal(autos.length, 2);
});

test('el contador mantiene el total y comunica coincidencias de búsqueda', () => {
  assert.equal(
    textoContador(8, 2, 'twin'),
    '🏎️ Total de carritos: 8 | Coincidencias: 2'
  );
});

test('conserva la foto al editar sin reemplazo y usa la nueva cuando existe', () => {
  const anterior = { foto: 'data:image/jpeg;base64,anterior' };
  assert.equal(resolverFoto(null, anterior), anterior.foto);
  assert.equal(resolverFoto('data:image/jpeg;base64,nueva', anterior), 'data:image/jpeg;base64,nueva');
  assert.equal(resolverFoto(null, null), null);
});
