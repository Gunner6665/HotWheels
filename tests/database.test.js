import test from 'node:test';
import assert from 'node:assert/strict';
import { omitirIdsExistentes } from '../database.js';

test('omits existing and repeated IDs without losing new records', () => {
  const autos = [
    { id: 1, nombre: 'Existing' },
    { id: 2, nombre: 'New' },
    { id: 2, nombre: 'Repeated in file' }
  ];

  const result = omitirIdsExistentes(autos, [1]);
  assert.deepEqual(result.nuevos.map(auto => auto.id), [2]);
  assert.equal(result.omitidos, 2);
});
