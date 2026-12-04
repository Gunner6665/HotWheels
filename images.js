export function calcularDimensionesImagen(ancho, alto, maximo = 640) {
  if (![ancho, alto, maximo].every(Number.isFinite) || ancho <= 0 || alto <= 0 || maximo <= 0) {
    throw new Error('Las dimensiones de la imagen no son válidas.');
  }

  const escala = Math.min(1, maximo / Math.max(ancho, alto));
  return {
    ancho: Math.max(1, Math.round(ancho * escala)),
    alto: Math.max(1, Math.round(alto * escala))
  };
}

export async function comprimirImagen(file) {
  const contenido = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer la imagen.'));
    reader.onabort = () => reject(new Error('Se canceló la lectura de la imagen.'));
    reader.readAsDataURL(file);
  });

  const imagen = await new Promise((resolve, reject) => {
    const elemento = new Image();
    elemento.onload = () => resolve(elemento);
    elemento.onerror = () => reject(new Error('El archivo seleccionado no es una imagen válida.'));
    elemento.src = contenido;
  });

  const dimensiones = calcularDimensionesImagen(imagen.naturalWidth, imagen.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = dimensiones.ancho;
  canvas.height = dimensiones.alto;
  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('No se pudo preparar la imagen.');

  contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}
