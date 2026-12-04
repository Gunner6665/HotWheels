import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularDimensionesImagen } from '../images.js';

test('reduce una imagen sin deformar la proporción', () => {
  assert.deepEqual(calcularDimensionesImagen(1600, 800), { ancho: 640, alto: 320 });
});

test('no aumenta imágenes que ya caben en el límite', () => {
  assert.deepEqual(calcularDimensionesImagen(320, 200), { ancho: 320, alto: 200 });
});

test('rechaza dimensiones inválidas', () => {
  assert.throws(() => calcularDimensionesImagen(0, 800), /dimensiones/);
});
