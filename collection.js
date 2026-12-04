export function validarAutosImportados(data) {
  if (!Array.isArray(data)) {
    throw new Error('El archivo debe contener una lista de autos.');
  }

  return data.map((auto, index) => {
    if (!auto || typeof auto !== 'object' || Array.isArray(auto)) {
      throw new Error(`El registro ${index + 1} no es válido.`);
    }

    if (typeof auto.id !== 'number' || !Number.isSafeInteger(auto.id) || auto.id < 1) {
      throw new Error(`El registro ${index + 1} no tiene un identificador válido.`);
    }
    if (typeof auto.nombre !== 'string' || !auto.nombre.trim()) {
      throw new Error(`El registro ${index + 1} no tiene un nombre válido.`);
    }
    if (typeof auto.modelo !== 'string' || !auto.modelo.trim()) {
      throw new Error(`El registro ${index + 1} no tiene un modelo válido.`);
    }
    if ((typeof auto.anio !== 'string' && typeof auto.anio !== 'number') ||
        !Number.isInteger(Number(auto.anio)) ||
        Number(auto.anio) < 1) {
      throw new Error(`El registro ${index + 1} no tiene un año válido.`);
    }
    if (typeof auto.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(auto.color)) {
      throw new Error(`El registro ${index + 1} no tiene un color válido.`);
    }
    if (auto.foto != null &&
        (typeof auto.foto !== 'string' || !/^data:image\/[a-z0-9.+-]+[;,]/i.test(auto.foto))) {
      throw new Error(`La foto del registro ${index + 1} no tiene un formato válido.`);
    }

    return {
      id: auto.id,
      nombre: auto.nombre.trim(),
      modelo: auto.modelo.trim(),
      anio: String(auto.anio),
      color: auto.color,
      foto: auto.foto || null
    };
  });
}

export function buscarAutos(autos, consulta) {
  const texto = consulta.trim().toLocaleLowerCase();
  if (!texto) return [...autos];

  return autos.filter(auto =>
    auto.nombre.toLocaleLowerCase().includes(texto) ||
    auto.modelo.toLocaleLowerCase().includes(texto)
  );
}

export function resolverFoto(fotoNueva, autoEditando) {
  return fotoNueva || (autoEditando ? autoEditando.foto : null) || null;
}

export function textoContador(total, coincidencias, consulta) {
  if (consulta.trim()) {
    return `🏎️ Total de carritos: ${total} | Coincidencias: ${coincidencias}`;
  }
  return `🏎️ Total de carritos: ${total}`;
}
