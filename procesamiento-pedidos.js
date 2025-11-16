/*
    Archivo: procesamiento-pedidos.js
    Propósito: demostrar y comparar Callbacks, Promises y Async/Await
    para un sistema de sincronización de datos.
*/

// === 1- La Base (Simulacion de APIs y funciones locales) ===

const configuracion = {
    apiA_url: "api-A-datos-usuarios",
    apiB_url: "api-B-datos-productos",
    timeoutGeneral: 1000, // Tiempo_: un segundo
    maxReintentos: 3,
    fallaRate: 0.3, // 30% de probabilidad de falla
};

/**
 * Simula la Descarga de una API.
 * Puede fallar o tardar demasiado.
 */


function descargarDatosAPI(urlApi, callback) {
    console.log(`[LOG]Iniciando descarga de datos desde ${urlApi}...`);
    const tiempoExito = 800;
    const tiempoFallo = 500;
    const tiempoTimeout = 1200;

// Simula el tiempo de timeout
if (urlApi === "api-timeout") {
    setTimeout(() => {
        callback(new Error(`Timeout descargando ${urlApi}`), null);
    }, tiempoTimeout);
    return;
}
// Simulacion de fallo aleatorio
if (Math.random() < configuracion.fallaRate) {
    setTimeout(() => {
        callback(new Error(`Error de red en ${urlApi}`), null);
    }, tiempoFallo);
    return;
}

// simulacion de exito
 setTimeout(() => {
    const data = { api: urlApi, contenido: `Datos de ${urlApi}`};
    callback(null, data); 
 }, tiempoExito);
}

/**
 * Simula el procesamiento de datos.           
 */
function procesarDatos(datosApiA, datosApiB, callback) {
    console.log("[LOG] Procesando datos...");
    setTimeout(() => {
        if (!datosApiA || !datosApiB) {
            callback(new Error("Faltan datos para procesar"), null);
            return;
        }
        const datosProcesados = {
            usuarios: datosApiA.contenido,
            productos: datosApiB.contenido,
            fecha: new Date().toDateString(),
        };
        callback(null, datosProcesados);
    }, 300);
}

/**
 * simula el guardado local de datos.
 */
function guardarLocal(datos, callback) {
    console.log("[LOG] Guardando datos localmente...");
    setTimeout(() => {
        if (datos.usuarios.includes("Error")) {
            callback(new Error("Datos corruptos, no se puede guardar"), null);
            return;
        }
        const reporte = { guardado: true, bytes: JSON.stringify(datos).length };
        callback(null, reporte);
    }, 200);
}

 // === 2- IMPLEMENTACION  CON CALLBACKS ===

 function sincronizarConCallbacks() {
    console.log("=== Iniciando Sincronizacion con Callbacks ===");

    descargarDatosAPI(configuracion.apiA_url, (errorA, datosA) => {
        if (errorA) {
            console.error(`[FALLO-CB] ${errorA.message}`);
            return;
        }
        console.log("[LOG-CB] Datos API A descargados.");

        descargarDatosAPI(configuracion.apiB_url, (errorB, datosB) => {
            if (errorB) {
                console.log(`[FALLO-CB] ${errorB.message}`);
                return;
            }   
            console.log("[LOG-CB] Datos API B descargados.");

            procesarDatos(datosA, datosB, (errorP, datosProc) => {
                if (errorP) {
                    console.error(`[FALLO-CB] ${errorP.message}`);
                    return;
                }   
                console.log("[LOG-CB] Datos procesados.");

                guardarLocal(datosProc, (errorG, reporte) => {
                    if (errorG) {
                        console.error(`[FALLO-CB] ${errorG.message}`);
                        return;
                    }
                    console.log(`[EXITO-CB] Datos guardados localmente: ${reporte.bytes} bytes.`);
                });
            });
        });
    });
 }

 // ==== 3- IMPLEMENTACION CON PROMISES ===
 // (Encaptulamos las funciones de callbacks para que devuelvan Promises)

    function descargarDatosPromise(urlApi) {
      return new Promise((resolve, reject) => {
        descargarDatosAPI(urlApi, (error, data) => {
            if (error) {
                reject(error);
            } else {
                resolve(data);
            }
        });
      });
    }   

  function procesarDatosPromise(datosApiA, datosApiB) {
    //                                 👇
    return new Promise((resolve, reject) => { 
        procesarDatos(datosApiA, datosApiB, (error, data) => {
            if (error) {
                reject(error);
            } else {
                resolve(data); // <-- Ahora 'resolve' sí existe
            }
        });
    });
}
// el flujo con promises es mucho mas limpio)

function sincronizarConPromises() {
    console.log("=== Iniciando Sincronizacion con Promises ===");

    // usamos promises.all para descargar en paralelo
    const descargasPromise = Promise.all([
        descargarDatosPromise(configuracion.apiA_url),
        descargarDatosPromise(configuracion.apiB_url)
    ]); 

    descargasPromise
    .then(([datosA, datosB]) => {
       console.log("[LOG-PR] APIs A y B  Datos descargados en paralelo.");
       return procesarDatosPromise(datosA, datosB);
    })
    .then(datosProcesados => {
        console.log("[LOG-PR] Datos procesados.");
        return guardarLocalPromise(datosProcesados);
    })
    .then(reporte => {
        console.log(`[EXITO-PR] Sincronizacion completa. ${reporte.bytes} bytes guardados.`); 
    })
    .catch(error => {
        // ¡un solo .catch para todos los errores!
        console.error(`[FALLO-PR] ${error.message}`);
    });
}
function guardarLocalPromise(datos) {
    return new Promise((resolve, reject) => {
        guardarLocal(datos, (error, reporte) => {
            if (error) {
                reject(error);
            } else {
                resolve(reporte);
            }
        });
    });
}

// === 4- IMPLEMENTACION CON ASYNC/AWAIT ===
async function sincronizarConAsyncAwait() {
    console.log("=== Iniciando Sincronizacion con Async/Await ===");

    try {
        // Paso 1: Descargas en paralelo
        console.log("[LOG-AA] Descargando datos de APIs en paralelo...");
        const [datosA, datosB] = await Promise.all([
            descargarDatosPromise(configuracion.apiA_url),
            descargarDatosPromise(configuracion.apiB_url)
        ]);
        console.log("[LOG-AA] Datos de APIs descargados.");

        // Paso 2: Procesar datos

        const datosProcesados = await procesarDatosPromise(datosA, datosB);
        console.log("[LOG-AA] Datos procesados.");

        // Paso 3: Guardar localmente
        const reporte = await guardarLocalPromise(datosProcesados);
        console.log(`[EXITO-AA] Sincronizacion completa. ${reporte.bytes} bytes guardados.`);
    } catch (error) {
        console.error(`[FALLO-AA] ${error.message}`);
    }
}



// === 5- Caracteristicas avanzadas (Reintentos y Timeouts) ===

function conTimeout(promisa, ms) {
const timeout = new Promise((_, reject) => {
    setTimeout(() => {
        reject(new Error(`Operacion supero los ${ms} ms (timeout)`));
    }, ms);
 });
return Promise.race([
    promisa,
    timeout
 ]);
}
/**
 * Un "helper" de reintentos.
 * Es una función que recibe otra función (que debe devolver una promesa)
 * y la ejecuta N veces hasta que tenga éxito.
 */

async function conReintentos(fnAsincrona, maxReintentos, descripcion) {
 let ultimoError = null;

 for (let i = 0; i < maxReintentos; i++) {
    try {
        if (i > 0) {
        console.log(`[LOG] Reintento ${i + 1}/${maxReintentos} para ${descripcion}...`);
    }       
    return await fnAsincrona(); // intentamos la operacion
  } catch (error) {
    ultimoError = error;
    console.warn(`[WARN] Fallo en intento ${i + 1} para ${descripcion}: ${error.message}`);
    // esoeramos un poco antes de reintentar
    await new Promise(res => setTimeout(res, 300));
    }
} 


// si salimos del bucle, todos los intentos fallaron
throw new Error(`Todos los ${maxReintentos} reintentos fallaron para ${descripcion}: ${ultimoError.message}`);
}

/**
 * Sincronizacion final con todas las caracteristicas avanzadas.
 */

async function sincronizacionProfesional() {
    console.log("=== Iniciando Sincronizacion Profesional ===");
    try {
        // usamos nuestros helpers
        const [datosA, datosB] = await Promise.all([
            conReintentos(
                () => conTimeout(descargarDatosPromise(configuracion.apiA_url), configuracion.timeoutGeneral),
                 configuracion.maxReintentos,
                 configuracion.apiA_url
            ),
            conReintentos(
              () => conTimeout(descargarDatosPromise(configuracion.apiB_url), configuracion.timeoutGeneral),
        configuracion.maxReintentos,
        configuracion.apiB_url
      )
    ]);
    console.log("[LOG-PRO] APIs A y B descargadas (con reintentos y timeout).");

    const datosProcesados = await procesarDatosPromise(datosA, datosB);
    console.log("[LOG-PRO] Datos procesados.");

    const reporte = await guardarLocalPromise(datosProcesados);
    console.log(`[EXITO-PRO] Sincronizacion completa. ${reporte.bytes} bytes guardados.`);

    } catch (error) {
        console.error(`[FALLO-PRO] ${error.message}`);
    }
}

// == 6- Ejecucion - Pruebas de las diferentes implementaciones ===

async function main () {

    // Callbacks (rapido y anidado)
    sincronizarConCallbacks();

    // Esperamos un poco para que la demo de callbacks termine
    await new Promise(res => setTimeout(res, 3000));

    // Demo 2: promises (mas limpio pero con .then())
//====== (Descomenta la siguiente línea para probarla)
  // sincronizarConPromises();
  
  // await new Promise(res => setTimeout(res, 3000));

  // Demo 3: Async/Await (limpio y legible)
  // (Descomenta la siguiente línea para probarla)
  // sincronizarConAsyncAwait();

  // await new Promise(res => setTimeout(res, 3000));
  
  // Demo 4: Profesional (la forma en que lo harías en un trabajo real)
  // Esta demo simulará fallos, así que presta atención a los logs.
  await sincronizacionProfesional();
}

main().then(() => {

  console.log("\n🏁 Demostración completada.");
});
