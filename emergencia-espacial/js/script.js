/* =========================================================
   PROTOCOLO ORIÓN-9 — LÓGICA PRINCIPAL Y ORQUESTACIÓN DE AUDIO
   ========================================================= */

const URL_NAVE_GIF = "https://res.cloudinary.com/djeljniac/image/upload/v1795821679/nave_aasfht.gif";
const URL_MISION_COMPLETADA_GIF = "https://res.cloudinary.com/djeljniac/image/upload/v1795821679/misioncompletada_zzyjrc.gif";

const FUENTES_AUDIO = {
    soundtrack: "https://res.cloudinary.com/djeljniac/video/upload/v1795825164/sountrack_ru6qun.mp3",
    ambiente1: "https://res.cloudinary.com/djeljniac/video/upload/v1795825429/ambiente1_hnlict.mp3",
    ambiente2: "https://res.cloudinary.com/djeljniac/video/upload/v1795825592/ambiente_2_jde0xo.mp3",
    typing: "https://res.cloudinary.com/djeljniac/video/upload/v1795825770/typing_snm7we.mp3"
};

// Jerarquía auditiva: voz (1.0) > soundtrack (0.32) > typing (0.20) > ambientes (0.10 / 0.08)
const PESOS_JERARQUIA = {
    soundtrack: 0.32,
    typing: 0.20,
    ambiente1: 0.10,
    ambiente2: 0.08
};

const PALETA_NEONES = [
    "rgba(0, 245, 255, 0.44)",    // Cian eléctrico cyberpunk
    "rgba(255, 0, 170, 0.38)",    // Magenta / fucsia neón
    "rgba(168, 85, 247, 0.38)",   // Púrpura neón
    "rgba(0, 255, 163, 0.34)",    // Verde / menta cyber
    "rgba(255, 214, 10, 0.32)"    // Amarillo neón
];
const orquestaAudio = {
    canales: {},
    silenciado: false,
    volumenMaestro: 0.85,
    timerPreSpeech: null
};

let idTemporizador = null;
let intervaloLucesEscotilla = null;

document.addEventListener("DOMContentLoaded", () => {
    inicializarOrquestaAudio();
    configurarManejadorAudioUI();

    const paginaActual = document.body.dataset.pagina;

    switch (paginaActual) {
        case "inicio":
            iniciarPaginaInicio();
            break;
        case "mision1":
            iniciarMision1();
            break;
        case "mision2":
            iniciarMision2();
            break;
        case "mision3":
            iniciarMision3();
            break;
        case "resultado":
            iniciarPaginaResultado();
            break;
    }
});

/* =========================================================
   LUCES Y SOMBRAS ALEATORIAS SOBRE LA ESCOTILLA
   ========================================================= */

function actualizarLucesYSombrasEscotilla() {
    const capaIluminacion = document.getElementById("iluminacion-escotilla");
    if (!capaIluminacion) return;

    const luzX = generarEnteroAleatorio(10, 90);
    const luzY = generarEnteroAleatorio(10, 85);
    const neonX = generarEnteroAleatorio(10, 90);
    const neonY = generarEnteroAleatorio(15, 90);
    const sombraX = generarEnteroAleatorio(10, 90);
    const sombraY = generarEnteroAleatorio(15, 90);

    const colorLuzPrincipal = PALETA_NEONES[generarEnteroAleatorio(0, PALETA_NEONES.length - 1)];
    const colorNeonSecundario = PALETA_NEONES[generarEnteroAleatorio(0, PALETA_NEONES.length - 1)];
    const intensidadSombra = (Math.random() * 0.32 + 0.52).toFixed(2);

    capaIluminacion.style.setProperty("--luz-x", `${luzX}%`);
    capaIluminacion.style.setProperty("--luz-y", `${luzY}%`);
    capaIluminacion.style.setProperty("--luz-color", colorLuzPrincipal);

    capaIluminacion.style.setProperty("--neon-x", `${neonX}%`);
    capaIluminacion.style.setProperty("--neon-y", `${neonY}%`);
    capaIluminacion.style.setProperty("--neon-color", colorNeonSecundario);

    capaIluminacion.style.setProperty("--sombra-x", `${sombraX}%`);
    capaIluminacion.style.setProperty("--sombra-y", `${sombraY}%`);
    capaIluminacion.style.setProperty("--sombra-intensidad", intensidadSombra);
}

function iniciarLucesDinamicasEscotilla() {
    if (intervaloLucesEscotilla !== null) {
        clearInterval(intervaloLucesEscotilla);
    }
    actualizarLucesYSombrasEscotilla();
    intervaloLucesEscotilla = setInterval(actualizarLucesYSombrasEscotilla, 1500);
}

/* =========================================================
   ORQUESTACIÓN DE SONIDO Y JERARQUÍA AUDITIVA
   ========================================================= */

function crearCanalAudio(src, loop = false, pesoBase = 0.2) {
    const audio = new Audio(src);
    audio.loop = loop;
    audio.preload = "auto";
    audio.dataset.pesoBase = String(pesoBase);
    audio.volume = calcularVolumenCanal(pesoBase);
    return audio;
}

function calcularVolumenCanal(pesoBase) {
    if (orquestaAudio.silenciado) return 0;
    return Math.max(0, Math.min(1, pesoBase * orquestaAudio.volumenMaestro));
}

function inicializarOrquestaAudio() {
    orquestaAudio.canales = {
        soundtrack: crearCanalAudio(FUENTES_AUDIO.soundtrack, true, PESOS_JERARQUIA.soundtrack),
        ambiente1: crearCanalAudio(FUENTES_AUDIO.ambiente1, true, PESOS_JERARQUIA.ambiente1),
        ambiente2: crearCanalAudio(FUENTES_AUDIO.ambiente2, true, PESOS_JERARQUIA.ambiente2),
        typing: crearCanalAudio(FUENTES_AUDIO.typing, false, PESOS_JERARQUIA.typing)
    };
}

function aplicarJerarquiaVolumenes() {
    Object.values(orquestaAudio.canales).forEach((canal) => {
        const peso = Number(canal.dataset.pesoBase || 0.2);
        canal.volume = calcularVolumenCanal(peso);
    });
}

function reproducirCanal(nombreCanal, reiniciarDesdeInicio = false) {
    const canal = orquestaAudio.canales[nombreCanal];
    if (!canal) return;

    const peso = Number(canal.dataset.pesoBase || 0.2);
    canal.volume = calcularVolumenCanal(peso);

    if (reiniciarDesdeInicio) {
        canal.currentTime = 0;
    }

    if (!orquestaAudio.silenciado) {
        canal.play().catch(() => {});
    }
}

function detenerCanal(nombreCanal) {
    const canal = orquestaAudio.canales[nombreCanal];
    if (!canal) return;
    canal.pause();
    canal.currentTime = 0;
}

function detenerTodosCanalesSFX() {
    if (orquestaAudio.timerPreSpeech) {
        clearTimeout(orquestaAudio.timerPreSpeech);
        orquestaAudio.timerPreSpeech = null;
    }
    ["soundtrack", "ambiente1", "ambiente2", "typing"].forEach(detenerCanal);
}

function orquestarSecuenciaConSpeech(textoSpeech, onInicioSpeech, onFinSpeech) {
    if (orquestaAudio.timerPreSpeech) {
        clearTimeout(orquestaAudio.timerPreSpeech);
        orquestaAudio.timerPreSpeech = null;
    }

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    reproducirCanal("soundtrack", false);
    reproducirCanal("ambiente1", false);
    reproducirCanal("ambiente2", false);
    reproducirCanal("typing", true);

    orquestaAudio.timerPreSpeech = setTimeout(() => {
        detenerCanal("typing");
        hablarMensaje(textoSpeech, onInicioSpeech, onFinSpeech);
    }, 2000);
}

function configurarManejadorAudioUI() {
    const btnToggle = document.getElementById("btn-toggle-audio");
    const slider = document.getElementById("slider-volumen-audio");
    const indicador = document.getElementById("indicador-volumen-audio");

    if (!btnToggle || !slider || !indicador) return;

    const sincronizarUI = () => {
        const porcentaje = Math.round(orquestaAudio.volumenMaestro * 100);
        slider.value = String(porcentaje);
        indicador.textContent = orquestaAudio.silenciado ? "MUTE" : `${porcentaje}%`;
        btnToggle.textContent = orquestaAudio.silenciado ? "🔇" : "🔈";
        btnToggle.classList.toggle("silenciado", orquestaAudio.silenciado);
    };

    btnToggle.addEventListener("click", () => {
        orquestaAudio.silenciado = !orquestaAudio.silenciado;
        aplicarJerarquiaVolumenes();

        if (orquestaAudio.silenciado) {
            if (orquestaAudio.timerPreSpeech) {
                clearTimeout(orquestaAudio.timerPreSpeech);
                orquestaAudio.timerPreSpeech = null;
            }
            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }
            Object.values(orquestaAudio.canales).forEach((c) => c.pause());
        } else {
            reproducirCanal("soundtrack", false);
            reproducirCanal("ambiente1", false);
            reproducirCanal("ambiente2", false);
        }

        sincronizarUI();
    });

    slider.addEventListener("input", () => {
        const val = Number(slider.value);
        orquestaAudio.volumenMaestro = val / 100;
        if (val > 0 && orquestaAudio.silenciado) {
            orquestaAudio.silenciado = false;
        } else if (val === 0) {
            orquestaAudio.silenciado = true;
        }
        aplicarJerarquiaVolumenes();
        sincronizarUI();
    });

    sincronizarUI();
}

/* =========================================================
   UTILIDADES COMPARTIDAS (VOZ, TEMPORIZADOR, NAVEGACIÓN)
   ========================================================= */

function hablarMensaje(texto, onInicio, onFin) {
    if (orquestaAudio.silenciado || !("speechSynthesis" in window)) {
        if (typeof onFin === "function") onFin();
        return;
    }

    window.speechSynthesis.cancel();

    const locucion = new SpeechSynthesisUtterance(texto);
    locucion.lang = "es-ES";
    locucion.rate = 1.02;
    locucion.pitch = 0.95;
    locucion.volume = Math.max(0.25, orquestaAudio.volumenMaestro);

    const voces = window.speechSynthesis.getVoices();
    const vozEspanol = voces.find((v) => v.lang.startsWith("es"));
    if (vozEspanol) {
        locucion.voice = vozEspanol;
    }

    locucion.onstart = () => {
        if (typeof onInicio === "function") onInicio();
    };

    locucion.onend = () => {
        if (typeof onFin === "function") onFin();
    };

    window.speechSynthesis.speak(locucion);
}

function detenerTemporizador() {
    if (idTemporizador !== null) {
        clearInterval(idTemporizador);
        idTemporizador = null;
    }
}

function iniciarTemporizador(segundosIniciales, alAgotarTiempo) {
    detenerTemporizador();

    let segundosRestantes = segundosIniciales;
    const spanTiempo = document.getElementById("temporizador");
    const cajaTiempo = document.querySelector(".caja-temporizador");

    if (spanTiempo) {
        spanTiempo.textContent = segundosRestantes;
    }

    idTemporizador = setInterval(() => {
        segundosRestantes--;

        if (spanTiempo) {
            spanTiempo.textContent = segundosRestantes;
        }

        if (cajaTiempo && segundosRestantes <= 5) {
            cajaTiempo.classList.add("tiempo-critico");
        }

        if (segundosRestantes <= 0) {
            detenerTemporizador();
            if (typeof alAgotarTiempo === "function") {
                alAgotarTiempo();
            }
        }
    }, 1000);
}

function mostrarFeedback(texto, tipo) {
    const elemento = document.getElementById("mensaje-feedback");
    if (!elemento) return;

    elemento.className = "mensaje-estado";
    if (tipo) {
        elemento.classList.add(`estado-${tipo}`);
    }
    elemento.textContent = texto;
}

function finalizarJuego(estado, motivo) {
    detenerTemporizador();
    detenerTodosCanalesSFX();
    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    sessionStorage.setItem("orion_resultado_estado", estado);
    sessionStorage.setItem("orion_resultado_motivo", motivo);

    window.location.href = "resultado.html";
}

function generarEnteroAleatorio(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generarNavesAleatorias(cantidad = 12) {
    const contenedor = document.getElementById("enjambre-naves");
    if (!contenedor) return;

    contenedor.innerHTML = "";

    for (let i = 0; i < cantidad; i++) {
        const nave = document.createElement("img");
        nave.src = URL_NAVE_GIF;
        nave.alt = "Nave espacial";
        nave.className = "nave-aleatoria";

        const planoRoll = Math.random();
        let tamano;
        let duracion;
        let zIndex;
        let opacidad;
        let filtro;

        if (planoRoll < 0.45) {
            tamano = generarEnteroAleatorio(24, 52);
            duracion = (Math.random() * 4 + 8.5).toFixed(2);
            zIndex = "1";
            opacidad = (Math.random() * 0.25 + 0.28).toFixed(2);
            filtro = "brightness(0.45) contrast(0.9)";
        } else if (planoRoll < 0.8) {
            tamano = generarEnteroAleatorio(75, 130);
            duracion = (Math.random() * 3 + 5.5).toFixed(2);
            zIndex = "2";
            opacidad = "0.82";
            filtro = "brightness(0.88)";
        } else {
            tamano = generarEnteroAleatorio(250, 430);
            duracion = (Math.random() * 2 + 3.2).toFixed(2);
            zIndex = "4";
            opacidad = "0.98";
            filtro = "drop-shadow(0 0 18px rgba(56, 189, 248, 0.45))";
        }

        const posX = generarEnteroAleatorio(-5, 88);
        const retraso = -(Math.random() * 9).toFixed(2);
        const derivaX = generarEnteroAleatorio(-28, 28);

        nave.style.width = `${tamano}px`;
        nave.style.left = `${posX}%`;
        nave.style.animationDuration = `${duracion}s`;
        nave.style.animationDelay = `${retraso}s`;
        nave.style.setProperty("--deriva-x", `${derivaX}px`);
        nave.style.zIndex = zIndex;
        nave.style.opacity = opacidad;
        nave.style.filter = filtro;

        contenedor.appendChild(nave);
    }
}

/* =========================================================
   PÁGINA 1: INICIO DE LA MISIÓN (index.html)
   ========================================================= */

function iniciarPaginaInicio() {
    generarNavesAleatorias(12);
    iniciarLucesDinamicasEscotilla();

    const btnRepetirVoz = document.getElementById("btn-repetir-voz");
    const btnIniciarMision = document.getElementById("btn-iniciar-mision");
    const estadoVoz = document.getElementById("estado-voz");

    const mensajeBienvenida =
        "Alerta, alerta. Bienvenido al Protocolo Orión nueve. " +
        "La nave espacial se encuentra en estado crítico y a punto de colisionar. " +
        "Tu objetivo es recuperar el control superando tres pruebas de seguridad consecutivas " +
        "antes de que se agote el tiempo en cada sistema. Presiona iniciar misión cuando estés listo.";

    const activarSecuenciaInicio = () => {
        if (estadoVoz) {
            estadoVoz.textContent = "🎵 Cargando banda sonora y ambientes...";
        }

        orquestarSecuenciaConSpeech(
            mensajeBienvenida,
            () => {
                if (estadoVoz) estadoVoz.textContent = "🔊 Transmitiendo alerta de voz...";
            },
            () => {
                if (estadoVoz) estadoVoz.textContent = "Asistente virtual IA en línea (en espera).";
            }
        );
    };

    if ("speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = () => {};
    }

    setTimeout(activarSecuenciaInicio, 250);

    document.addEventListener("pointerdown", function desbloquearPrimeraInteraccion() {
        if (!orquestaAudio.silenciado && orquestaAudio.canales.soundtrack && orquestaAudio.canales.soundtrack.paused) {
            activarSecuenciaInicio();
        }
        document.removeEventListener("pointerdown", desbloquearPrimeraInteraccion);
    });

    btnRepetirVoz.addEventListener("click", activarSecuenciaInicio);

    btnIniciarMision.addEventListener("click", () => {
        detenerTodosCanalesSFX();
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
        sessionStorage.clear();
        sessionStorage.setItem("orion_mision_iniciada", "true");
        window.location.href = "html/mision1.html";
    });
}

/* =========================================================
   PÁGINA 2: MISIÓN 1 — RESTABLECER ENERGÍA (mision1.html)
   ========================================================= */

function iniciarMision1() {
    if (sessionStorage.getItem("orion_mision_iniciada") !== "true") {
        window.location.href = "../index.html";
        return;
    }

    const displayOperacion = document.getElementById("operacion-matematica");
    const formulario = document.getElementById("form-mision1");
    const inputRespuesta = document.getElementById("respuesta-mision1");
    const btnValidar = document.getElementById("btn-validar-mision1");
    const btnSiguiente = document.getElementById("btn-siguiente-mision");

    let misionResuelta = false;

    const operadores = ["+", "-", "*"];
    const operador = operadores[generarEnteroAleatorio(0, operadores.length - 1)];
    let num1, num2, resultadoCorrecto;

    if (operador === "*") {
        num1 = generarEnteroAleatorio(3, 12);
        num2 = generarEnteroAleatorio(2, 9);
        resultadoCorrecto = num1 * num2;
        displayOperacion.textContent = `${num1} × ${num2}`;
    } else if (operador === "+") {
        num1 = generarEnteroAleatorio(12, 55);
        num2 = generarEnteroAleatorio(10, 45);
        resultadoCorrecto = num1 + num2;
        displayOperacion.textContent = `${num1} + ${num2}`;
    } else {
        num1 = generarEnteroAleatorio(30, 80);
        num2 = generarEnteroAleatorio(5, 29);
        resultadoCorrecto = num1 - num2;
        displayOperacion.textContent = `${num1} - ${num2}`;
    }

    orquestarSecuenciaConSpeech("Misión uno. Resuelve la operación matemática para restablecer la energía.");
    inputRespuesta.focus();

    iniciarTemporizador(20, () => {
        if (!misionResuelta) {
            finalizarJuego(
                "derrota",
                "Se agotó el tiempo para calibrar el sistema de energía en la Misión 1."
            );
        }
    });

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        if (misionResuelta) return;

        reproducirCanal("typing", true);

        const valorTexto = inputRespuesta.value.trim();
        if (valorTexto === "" || Number.isNaN(Number(valorTexto))) {
            mostrarFeedback("Ingresa un valor numérico válido antes de calibrar.", "aviso");
            inputRespuesta.focus();
            return;
        }

        const respuestaUsuario = Number(valorTexto);

        if (respuestaUsuario === resultadoCorrecto) {
            misionResuelta = true;
            detenerTemporizador();

            inputRespuesta.disabled = true;
            btnValidar.disabled = true;

            sessionStorage.setItem("orion_mision1_completada", "true");
            mostrarFeedback("¡Energía restablecida! Circuitos principales estabilizados.", "exito");
            hablarMensaje("Energía restablecida. Puedes avanzar a la siguiente misión.");

            btnSiguiente.classList.remove("oculto");
            btnSiguiente.focus();
        } else {
            mostrarFeedback("Valor incorrecto. Recalcula e inténtalo de nuevo.", "error");
            inputRespuesta.value = "";
            inputRespuesta.focus();
        }
    });

    btnSiguiente.addEventListener("click", () => {
        detenerTodosCanalesSFX();
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
        window.location.href = "mision2.html";
    });
}

/* =========================================================
   PÁGINA 3: MISIÓN 2 — DESBLOQUEAR NAVEGACIÓN (mision2.html)
   ========================================================= */

function iniciarMision2() {
    if (sessionStorage.getItem("orion_mision1_completada") !== "true") {
        window.location.href = "../index.html";
        return;
    }

    const displayIntentos = document.getElementById("intentos-restantes");
    const formulario = document.getElementById("form-mision2");
    const inputCodigo = document.getElementById("codigo-mision2");
    const btnValidar = document.getElementById("btn-validar-mision2");
    const btnSiguiente = document.getElementById("btn-siguiente-mision");

    const codigoSecreto = generarEnteroAleatorio(1, 20);
    let intentosRestantes = 5;
    let misionResuelta = false;

    displayIntentos.textContent = intentosRestantes;
    orquestarSecuenciaConSpeech("Misión dos. Descubre el código secreto entre uno y veinte para desbloquear la navegación.");
    inputCodigo.focus();

    iniciarTemporizador(20, () => {
        if (!misionResuelta) {
            finalizarJuego(
                "derrota",
                "Se agotó el tiempo antes de desbloquear el sistema de navegación en la Misión 2."
            );
        }
    });

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        if (misionResuelta) return;

        reproducirCanal("typing", true);

        const valorTexto = inputCodigo.value.trim();
        const numeroIngresado = Number(valorTexto);

        if (
            valorTexto === "" ||
            !Number.isInteger(numeroIngresado) ||
            numeroIngresado < 1 ||
            numeroIngresado > 20
        ) {
            mostrarFeedback("Introduce un número entero válido entre 1 y 20.", "aviso");
            inputCodigo.focus();
            return;
        }

        if (numeroIngresado === codigoSecreto) {
            misionResuelta = true;
            detenerTemporizador();

            inputCodigo.disabled = true;
            btnValidar.disabled = true;

            sessionStorage.setItem("orion_mision2_completada", "true");
            mostrarFeedback(`¡Código ${codigoSecreto} aceptado! Sistema de navegación desbloqueado.`, "exito");
            hablarMensaje("Código correcto. Navegación desbloqueada. Avanza hacia el reactor.");

            btnSiguiente.classList.remove("oculto");
            btnSiguiente.focus();
            return;
        }

        intentosRestantes--;
        displayIntentos.textContent = intentosRestantes;

        if (intentosRestantes <= 0) {
            finalizarJuego(
                "derrota",
                `Agotaste los 5 intentos permitidos en la Misión 2. El código secreto era ${codigoSecreto}.`
            );
            return;
        }

        const pista = numeroIngresado < codigoSecreto ? "MAYOR" : "MENOR";
        mostrarFeedback(
            `Código incorrecto. El número secreto es ${pista} que ${numeroIngresado}.`,
            "error"
        );
        inputCodigo.value = "";
        inputCodigo.focus();
    });

    btnSiguiente.addEventListener("click", () => {
        detenerTodosCanalesSFX();
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
        window.location.href = "mision3.html";
    });
}

/* =========================================================
   PÁGINA 4: MISIÓN 3 — ESTABILIZAR REACTOR (mision3.html)
   ========================================================= */

function iniciarMision3() {
    if (sessionStorage.getItem("orion_mision2_completada") !== "true") {
        window.location.href = "../index.html";
        return;
    }

    const displayTemperatura = document.getElementById("temperatura-reactor");
    const botonesAccion = document.querySelectorAll(".btn-accion-reactor");

    const temperaturaActual = generarEnteroAleatorio(50, 150);
    let misionFinalizada = false;

    displayTemperatura.textContent = `${temperaturaActual} °C`;

    let accionCorrecta = "";
    if (temperaturaActual > 100) {
        accionCorrecta = "ENFRIAR";
    } else if (temperaturaActual >= 70 && temperaturaActual <= 100) {
        accionCorrecta = "MANTENER";
    } else {
        accionCorrecta = "CALENTAR";
    }

    orquestarSecuenciaConSpeech(
        `Misión tres. La temperatura del reactor es de ${temperaturaActual} grados centígrados. Selecciona la maniobra de estabilización.`
    );

    iniciarTemporizador(20, () => {
        if (!misionFinalizada) {
            finalizarJuego(
                "derrota",
                "El reactor colapsó por falta de respuesta a tiempo en la Misión 3."
            );
        }
    });

    botonesAccion.forEach((boton) => {
        boton.addEventListener("click", () => {
            if (misionFinalizada) return;
            misionFinalizada = true;
            detenerTemporizador();

            botonesAccion.forEach((b) => (b.disabled = true));

            const accionElegida = boton.dataset.accion;

            if (accionElegida === accionCorrecta) {
                sessionStorage.setItem("orion_mision3_completada", "true");
                mostrarFeedback("¡Maniobra exitosa! Estabilizando núcleo...", "exito");
                setTimeout(() => {
                    finalizarJuego(
                        "victoria",
                        `Reactor estabilizado a ${temperaturaActual} °C mediante maniobra ${accionCorrecta}. Todos los sistemas de la nave están bajo control.`
                    );
                }, 900);
            } else {
                finalizarJuego(
                    "derrota",
                    `Maniobra incorrecta (${accionElegida}) para una temperatura de ${temperaturaActual} °C. Se requería ${accionCorrecta}.`
                );
            }
        });
    });
}

/* =========================================================
   PÁGINAS 5 y 6: PANTALLA DE RESULTADO (resultado.html)
   ========================================================= */

function iniciarPaginaResultado() {
    const estado = sessionStorage.getItem("orion_resultado_estado");
    const motivo = sessionStorage.getItem("orion_resultado_motivo");

    if (!estado || !motivo) {
        window.location.href = "../index.html";
        return;
    }

    const panelResultado = document.getElementById("panel-resultado");
    const badgeResultado = document.getElementById("badge-resultado");
    const tituloResultado = document.getElementById("titulo-resultado");
    const mensajeResultado = document.getElementById("mensaje-resultado");
    const detalleResultado = document.getElementById("detalle-resultado");
    const btnRepetirResultado = document.getElementById("btn-repetir-resultado");
    const btnReiniciarJuego = document.getElementById("btn-reiniciar-juego");

    let textoVozFinal = "";

    if (estado === "victoria") {
        panelResultado.classList.add("resultado-victoria");
        badgeResultado.textContent = "PROTOCOLO COMPLETADO // NAVE A SALVO";
        tituloResultado.textContent = "MISIÓN COMPLETADA";
        mensajeResultado.textContent =
            "¡Excelente trabajo, comandante! Has recuperado el control total de la nave y evitado la colisión.";
        detalleResultado.textContent = `Detalle de telemetría: ${motivo}`;

        textoVozFinal =
            "Misión completada. Excelente trabajo, comandante. Has recuperado el control total de la nave y evitado la colisión.";
    } else {
        panelResultado.classList.add("resultado-derrota");
        badgeResultado.textContent = "FALLA CRÍTICA // COLISIÓN INMINENTE";
        tituloResultado.textContent = "MISIÓN FALLIDA";
        mensajeResultado.textContent =
            "No se logró estabilizar la nave a tiempo. Los sistemas principales han colapsado.";
        detalleResultado.textContent = `Causa del fallo: ${motivo}`;

        textoVozFinal = `Misión fallida. ${motivo} Puedes intentarlo nuevamente.`;
    }

    setTimeout(() => {
        orquestarSecuenciaConSpeech(textoVozFinal);
    }, 300);

    btnRepetirResultado.addEventListener("click", () => {
        orquestarSecuenciaConSpeech(textoVozFinal);
    });

    btnReiniciarJuego.addEventListener("click", () => {
        detenerTodosCanalesSFX();
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
        sessionStorage.clear();
        window.location.href = "../index.html";
    });
}




