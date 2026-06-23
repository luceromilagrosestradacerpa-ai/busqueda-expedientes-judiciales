/* ==========================================================================
   LÓGICA DEL CLIENTE - SISTEMA DE BÚSQUEDA DE EXPEDIENTES CEJ (ESTADO VACÍO)
   ========================================================================== */

// ==========================================================================
// PERSISTENCIA LOCAL DE DATOS Y ARCHIVOS (INDEXEDDB)
// ==========================================================================
const dbHelper = {
  db: null,
  init: function(callback) {
    const request = indexedDB.open("CejAppDB", 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files");
      }
      if (!db.objectStoreNames.contains("state")) {
        db.createObjectStore("state");
      }
    };
    request.onsuccess = (e) => {
      this.db = e.target.result;
      if (callback) callback();
    };
    request.onerror = (e) => {
      console.error("IndexedDB error:", e);
      if (callback) callback();
    };
  },
  saveState: function(key, val) {
    if (!this.db) return;
    const tx = this.db.transaction("state", "readwrite");
    const store = tx.objectStore("state");
    store.put(val, key);
  },
  getState: function(key, callback) {
    if (!this.db) {
      callback(null);
      return;
    }
    const tx = this.db.transaction("state", "readonly");
    const store = tx.objectStore("state");
    const req = store.get(key);
    req.onsuccess = () => callback(req.result);
    req.onerror = () => callback(null);
  },
  saveFile: function(key, fileBlob) {
    if (!this.db) return;
    const tx = this.db.transaction("files", "readwrite");
    const store = tx.objectStore("files");
    store.put(fileBlob, key);
  },
  getFile: function(key, callback) {
    if (!this.db) {
      callback(null);
      return;
    }
    const tx = this.db.transaction("files", "readonly");
    const store = tx.objectStore("files");
    const req = store.get(key);
    req.onsuccess = () => callback(req.result);
    req.onerror = () => callback(null);
  }
};

// --- ESTRUCTURA DE LOS 30 CASILLEROS DE LA LÍNEA DE TIEMPO (VACÍOS POR DEFECTO) ---
const DOCUMENTOS_EXPEDIENTE = [
  { index: 1, title: "ESCRITO N° 01: DEMANDA LABORAL", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandante", status: "Pendiente", content: "", notified: false },
  { index: 2, title: "RESOLUCIÓN N° 01", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 3, title: "ESCRITO N° 02: APERSONAMIENTO Y ABSOLUCIÓN DE DEMANDA", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandado", status: "Pendiente", content: "", notified: false },
  { index: 4, title: "ESCRITO N° 03: ACTA DE AUDIENCIA DE CONCILIACIÓN CONJUNTA", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 5, title: "ESCRITO N° 04: ACTA DE AUDIENCIA DE JUZGAMIENTO", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 6, title: "SENTENCIA", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 7, title: "ESCRITO N° 05: INTERPONGO RECURSO DE APELACIÓN", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandado", status: "Pendiente", content: "", notified: false },
  { index: 8, title: "ESCRITO N° 06: SOLICITO COPIAS CERTIFICADAS", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandante", status: "Pendiente", content: "", notified: false },
  { index: 9, title: "RESOLUCIÓN N° 02", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 10, title: "RESOLUCIÓN N° 03", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 11, title: "RESOLUCIÓN N° 04", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 12, title: "ESCRITO N° 07: APERSONAMIENTO Y OTROS", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandante", status: "Pendiente", content: "", notified: false },
  { index: 13, title: "RESOLUCIÓN N° 05", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 14, title: "ESCRITO N° 08: ACTA DE REGISTRO DE AUDIENCIA (AUDIENCIA PÚBLICA DE VISTA DE LA CAUSA)", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 15, title: "SENTENCIA", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 16, title: "ESCRITO N° 09: ACTA DE INCONCURRENCIA AL ACTO DE NOTIFICACIÓN", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 17, title: "RESOLUCIÓN N° 06", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 18, title: "RESOLUCIÓN N° 07", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 19, title: "ESCRITO N° 10: EJECUCIÓN DE SENTENCIA Y OTRO", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandante", status: "Pendiente", content: "", notified: false },
  { index: 20, title: "ESCRITO N° 11: SE PROVEA ESCRITO", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandante", status: "Pendiente", content: "", notified: false },
  { index: 21, title: "RESOLUCIÓN N° 08", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 22, title: "ESCRITO N° 12: OFICIOS", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 23, title: "RESOLUCIÓN N° 09", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 24, title: "ESCRITO N° 13: REITERESE EJECUCIÓN DE SENTENCIA", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandado", status: "Pendiente", content: "", notified: false },
  { index: 25, title: "RESOLUCIÓN N° 10", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 26, title: "ESCRITO N° 14: SE HAGA EFECTIVO EL APERCIBIMIENTO", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandante", status: "Pendiente", content: "", notified: false },
  { index: 27, title: "RESOLUCIÓN N° 11", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 28, title: "ESCRITO N° 15: ABSUELVO TRASLADO Y OTRO", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "demandante", status: "Pendiente", content: "", notified: false },
  { index: 29, title: "RESOLUCIÓN N° 12", date: "", type: "resolucion", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false },
  { index: 30, title: "ESCRITO N° 16: ACTA DE REPOSICIÓN JUDICIAL", date: "", type: "escrito", desc: "Casillero procesal vacío. Archivo pendiente de carga.", sender: "juzgado", status: "Pendiente", content: "", notified: false }
];

// --- BANDEJA DE NOTIFICACIONES ELECTRÓNICAS SINOE (VACÍA POR DEFECTO) ---
const NOTIFICACIONES_CASILLA = [];

// --- MOCK DATABASE DE IDENTIDADES (RENIEC) ---
const MOCK_RENIEC = {
  "71000093": {
    dni: "71000093",
    apellidos: "DURAN ALMANZA AYCAYA",
    nombres: "HUGO",
    fechaNac: "24/10/1988",
    sexo: "MASCULINO",
    estadoCivil: "SOLTERO",
    direccion: "Jr. Lampa N° 340, Barrio Porteño, Puno",
    grupoVotacion: "018596",
    fechaEmision: "15/05/2021",
    foto: "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=150&auto=format&fit=crop&q=60",
    signature: "H. Duran A."
  },
  "10459384": {
    dni: "10459384",
    apellidos: "HUAMÁN MAMANI",
    nombres: "CARLOS ALBERTO",
    fechaNac: "12/03/1975",
    sexo: "MASCULINO",
    estadoCivil: "CASADO",
    direccion: "Av. Sesquicentenario N° 450, Huajsapata, Puno",
    grupoVotacion: "049586",
    fechaEmision: "02/09/2023",
    foto: "👨‍⚖️",
    signature: "Dr. Carlos Huamán M."
  },
  "20549284": {
    dni: "20549284",
    apellidos: "BENAVIDES VILCA",
    nombres: "JUAN CARLOS",
    fechaNac: "08/07/1980",
    sexo: "MASCULINO",
    estadoCivil: "CASADO",
    direccion: "Jr. Deustua N° 782, Cercado, Puno",
    grupoVotacion: "034829",
    fechaEmision: "11/11/2022",
    foto: "🧔",
    signature: "J.C. Benavides"
  }
};

// --- VARIABLE GLOBAL DE ARCHIVOS Y BASE DE DATOS DE SESIÓN ---
let FILES_CARGADOS = {};
let FILES_NOTIFICACIONES_CARGADOS = {};
let currentNotifFilter = 'all';
let captchaValido = "";
let documentoActualEnVisor = null;
let idNotifDestinoSubida = null;

// ==========================================
// INICIALIZACIÓN
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  // Ajustar fecha actual
  const dateDisplay = document.getElementById("currentDateDisplay");
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  if (dateDisplay) {
    dateDisplay.textContent = new Date().toLocaleDateString('es-PE', options);
  }

  // Inicializar Captcha
  generarCaptcha();

  // Asignar fotos a AsViJ
  const asvijMainPhoto = document.getElementById("asvijMainPhoto");
  const asvijMiniPhoto = document.getElementById("asvijMiniPhoto");
  if (asvijMainPhoto) asvijMainPhoto.src = "assets/asvij.png";
  if (asvijMiniPhoto) asvijMiniPhoto.src = "assets/asvij.png";

  // Event Listeners de Acceso
  document.getElementById("refreshCaptchaBtn").addEventListener("click", generarCaptcha);
  document.getElementById("btnAccessSubmit").addEventListener("click", validarAcceso);
  document.getElementById("btnAccessDemoQuick").addEventListener("click", ingresarAlPortal);
  
  document.getElementById("captchaInput").addEventListener("keypress", (e) => {
    if (e.key === "Enter") validarAcceso();
  });
  
  document.getElementById("systemPassword").addEventListener("keypress", (e) => {
    if (e.key === "Enter") validarAcceso();
  });
  
  // Event Listeners de Búsqueda (Post-Login)
  document.getElementById("btnConsultarExpediente").addEventListener("click", realizarBusquedaExpediente);
  document.getElementById("expedienteSearchInput").addEventListener("keypress", (e) => {
    if (e.key === "Enter") realizarBusquedaExpediente();
  });
  
  document.getElementById("btnLogout").addEventListener("click", logout);

  // Event Listeners de Modales
  document.getElementById("btnModalClose").addEventListener("click", cerrarModalDocumento);
  document.getElementById("btnModalPrint").addEventListener("click", imprimirDocumentoActual);
  document.getElementById("btnModalDownload").addEventListener("click", descargarDocumentoActual);
  
  // Event Listeners de Chat
  document.getElementById("asvijTriggerBtn").addEventListener("click", toggleAsvijChat);
  document.getElementById("btnCloseChat").addEventListener("click", toggleAsvijChat);
  document.getElementById("btnChatSend").addEventListener("click", enviarMensajeChat);
  document.getElementById("chatInputText").addEventListener("keypress", (e) => {
    if (e.key === "Enter") enviarMensajeChat();
  });

  // Event Listeners RENIEC
  document.getElementById("btnReniecSearch").addEventListener("click", buscarEnReniec);
  document.getElementById("reniecDniSearch").addEventListener("keypress", (e) => {
    if (e.key === "Enter") buscarEnReniec();
  });

  // Listener para subida global de archivos
  document.getElementById("globalTimelineFileInput").addEventListener("change", procesarSubidaArchivo);

  // Listener para subida global de notificaciones
  document.getElementById("globalNotifFileInput").addEventListener("change", procesarSubidaArchivoNotif);

  // Inicializar DB y cargar estados/archivos
  dbHelper.init(() => {
    dbHelper.getState("DOCUMENTOS_EXPEDIENTE", (savedDocs) => {
      if (savedDocs) {
        DOCUMENTOS_EXPEDIENTE.length = 0;
        DOCUMENTOS_EXPEDIENTE.push(...savedDocs);
      }
      
      dbHelper.getState("NOTIFICACIONES_CASILLA", (savedNotifs) => {
        if (savedNotifs) {
          NOTIFICACIONES_CASILLA.length = 0;
          NOTIFICACIONES_CASILLA.push(...savedNotifs);
        }
        
        dbHelper.getState("FILES_CARGADOS", (savedFilesMeta) => {
          if (savedFilesMeta) {
            FILES_CARGADOS = savedFilesMeta;
            const keys = Object.keys(FILES_CARGADOS);
            let loadedCount = 0;
            if (keys.length === 0) {
              loadNotifFiles();
            } else {
              keys.forEach((index) => {
                dbHelper.getFile("timeline_" + index, (blob) => {
                  if (blob) {
                    FILES_CARGADOS[index].blobUrl = URL.createObjectURL(blob);
                  }
                  loadedCount++;
                  if (loadedCount === keys.length) {
                    loadNotifFiles();
                  }
                });
              });
            }
          } else {
            loadNotifFiles();
          }
        });
      });
    });
  });

  function loadNotifFiles() {
    dbHelper.getState("FILES_NOTIFICACIONES_CARGADOS", (savedNotifFilesMeta) => {
      if (savedNotifFilesMeta) {
        FILES_NOTIFICACIONES_CARGADOS = savedNotifFilesMeta;
        const keys = Object.keys(FILES_NOTIFICACIONES_CARGADOS);
        let loadedCount = 0;
        if (keys.length === 0) {
          completeLoad();
        } else {
          keys.forEach((id) => {
            dbHelper.getFile("notif_" + id, (blob) => {
              if (blob) {
                FILES_NOTIFICACIONES_CARGADOS[id].blobUrl = URL.createObjectURL(blob);
              }
              loadedCount++;
              if (loadedCount === keys.length) {
                completeLoad();
              }
            });
          });
        }
      } else {
        completeLoad();
      }
    });
  }

  function completeLoad() {
    renderTimeline();
    renderNotifications();
  }
});

// ==========================================
// ACCESO, CONTRASEÑA Y CAPTCHA
// ==========================================
let activeAccessMethod = 'captcha';

function switchAccessMethod(method) {
  activeAccessMethod = method;
  const captchaTab = document.getElementById("btnAccessTabCaptcha");
  const passwordTab = document.getElementById("btnAccessTabPassword");
  const captchaBody = document.getElementById("captchaFormBody");
  const passwordBody = document.getElementById("passwordFormBody");

  if (method === 'captcha') {
    captchaTab.classList.add("active");
    passwordTab.classList.remove("active");
    captchaBody.classList.remove("hidden");
    passwordBody.classList.add("hidden");
  } else {
    captchaTab.classList.remove("active");
    passwordTab.classList.add("active");
    captchaBody.classList.add("hidden");
    passwordBody.classList.remove("hidden");
  }
  document.getElementById("accessErrorMessage").classList.add("hidden");
}

function generarCaptcha() {
  const canvas = document.getElementById("captchaCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f8f9fa";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  const caracteres = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomCode = "";
  for (let i = 0; i < 4; i++) {
    randomCode += caracteres.charAt(Math.floor(Math.random() * caracteres.length));
  }
  captchaValido = randomCode;

  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `rgba(${Math.floor(Math.random()*150)}, ${Math.floor(Math.random()*150)}, ${Math.floor(Math.random()*150)}, 0.4)`;
    ctx.beginPath();
    ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
    ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
    ctx.stroke();
  }

  ctx.font = "bold 26px 'Outfit', Courier, monospace";
  for (let i = 0; i < captchaValido.length; i++) {
    const char = captchaValido[i];
    ctx.fillStyle = `rgb(${Math.floor(Math.random()*100)}, ${Math.floor(Math.random()*50)}, 50)`;
    
    ctx.save();
    const x = 30 + i * 35;
    const y = 35 + (Math.random() * 8 - 4);
    const angle = (Math.random() * 30 - 15) * Math.PI / 180;
    
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillText(char, -10, 0);
    ctx.restore();
  }

  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = `rgba(${Math.floor(Math.random()*100)},${Math.floor(Math.random()*100)},${Math.floor(Math.random()*100)},0.3)`;
    ctx.beginPath();
    ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height, Math.random() * 2, 0, Math.PI*2);
    ctx.fill();
  }
}

function validarAcceso() {
  const errMsg = document.getElementById("accessErrorMessage");
  errMsg.classList.add("hidden");

  if (activeAccessMethod === 'captcha') {
    const inputVal = document.getElementById("captchaInput").value.trim().toUpperCase();
    if (inputVal === captchaValido) {
      ingresarAlPortal();
    } else {
      errMsg.classList.remove("hidden");
      errMsg.textContent = "❌ Captcha incorrecto. Verifique e intente nuevamente.";
      generarCaptcha();
    }
  } else {
    const passVal = document.getElementById("systemPassword").value;
    if (passVal === "CEJ2026") {
      ingresarAlPortal();
    } else {
      errMsg.classList.remove("hidden");
      errMsg.textContent = "❌ Contraseña incorrecta. Intente de nuevo.";
    }
  }
}

function ingresarAlPortal() {
  const accessScreen = document.getElementById("accessScreen");
  const searchScreen = document.getElementById("searchScreen");
  
  accessScreen.classList.add("hidden");
  searchScreen.classList.remove("hidden");
}

function realizarBusquedaExpediente() {
  const searchInput = document.getElementById("expedienteSearchInput").value.trim();
  const searchScreen = document.getElementById("searchScreen");
  const appContainer = document.getElementById("appContainer");
  
  // Set the case number to '00170-2023-0-2101-JR-LA-01' or the input value
  const numExp = searchInput || "00170-2023-0-2101-JR-LA-01";
  
  // Update header and sidebar with the search query
  document.getElementById("caseNumberTitle").textContent = `Expediente N° ${numExp}`;
  document.getElementById("caseNumberSidebar").textContent = numExp;

  searchScreen.classList.add("hidden");
  appContainer.classList.remove("hidden");

  setTimeout(() => {
    mostrarMensajeBienvenidaAsvij();
  }, 1000);
}

function logout() {
  document.getElementById("appContainer").classList.add("hidden");
  const searchScreen = document.getElementById("searchScreen");
  if (searchScreen) {
    searchScreen.classList.add("hidden");
  }
  document.getElementById("accessScreen").classList.remove("hidden");
  document.getElementById("captchaInput").value = "";
  document.getElementById("systemPassword").value = "";
  document.getElementById("expedienteSearchInput").value = "00170-2023-0-2101-JR-LA-01";
  generarCaptcha();
}

// ==========================================
// CONTROL DE NAVEGACIÓN Y TABS DE LA APP
// ==========================================
function switchMainTab(tabName) {
  const btnTimeline = document.getElementById("btnTabTimeline");
  const btnNotifications = document.getElementById("btnTabNotifications");
  const btnReniec = document.getElementById("btnTabReniec");

  const tabTimeline = document.getElementById("tabContentTimeline");
  const tabNotifications = document.getElementById("tabContentNotifications");
  const tabReniec = document.getElementById("tabContentReniec");

  btnTimeline.classList.remove("active");
  btnNotifications.classList.remove("active");
  btnReniec.classList.remove("active");

  tabTimeline.classList.add("hidden");
  tabNotifications.classList.add("hidden");
  tabReniec.classList.add("hidden");

  if (tabName === 'timeline') {
    btnTimeline.classList.add("active");
    tabTimeline.classList.remove("hidden");
  } else if (tabName === 'notifications') {
    btnNotifications.classList.add("active");
    tabNotifications.classList.remove("hidden");
    marcarNotificacionesComoLeidas();
  } else if (tabName === 'reniec') {
    btnReniec.classList.add("active");
    tabReniec.classList.remove("hidden");
  }
}

// ==========================================
// RENDERIZADO DE LÍNEA DE TIEMPO
// ==========================================
function renderTimeline() {
  const container = document.getElementById("timelineContainer");
  if (!container) return;

  container.innerHTML = "";

  DOCUMENTOS_EXPEDIENTE.forEach((doc) => {
    const node = document.createElement("div");
    node.className = `timeline-node`;
    
    if (doc.index === 6 || doc.index === 15) {
      node.classList.add("sentencia");
    } else if (doc.index === 30) {
      node.classList.add("reposicion");
    }
    
    let typeClass = 'escrito';
    if (doc.type === 'resolucion') typeClass = 'resolucion';
    if (doc.type === 'acta') typeClass = 'acta';
    if (doc.type === 'oficio') typeClass = 'oficio';

    const typeLabel = doc.type.toUpperCase();

    const tieneCustomFile = FILES_CARGADOS[doc.index] ? true : false;
    const fileLabel = tieneCustomFile ? `📁 Cargado (${FILES_CARGADOS[doc.index].name})` : `📭 Vacío`;
    const nodeDesc = tieneCustomFile ? `Archivo cargado por el usuario: ${FILES_CARGADOS[doc.index].name}` : doc.desc;
    const nodeDate = tieneCustomFile ? FILES_CARGADOS[doc.index].fechaCarga : "Pendiente";

    node.innerHTML = `
      <div class="timeline-node-dot">${doc.index}</div>
      <div class="timeline-node-card">
        <div class="timeline-node-content">
          <div class="timeline-node-header">
            <span class="timeline-node-index">Doc N° ${String(doc.index).padStart(2, '0')}</span>
            <span class="timeline-node-date">📅 ${nodeDate}</span>
            <span class="timeline-node-type-badge ${typeClass}">${typeLabel}</span>
            <span class="timeline-node-type-badge" style="background-color: ${tieneCustomFile ? '#c6f6d5' : '#fed7d7'}; color: ${tieneCustomFile ? '#22543d' : '#742a2a'};">${fileLabel}</span>
          </div>
          <h4 class="timeline-node-title">${doc.title}</h4>
          <p class="timeline-node-desc">${nodeDesc}</p>
          <div class="timeline-node-actions">
            <button class="btn-doc-action view" onclick="visualizarDocumento(${doc.index})">👁️ Visualizar</button>
            <button class="btn-doc-action upload" onclick="abrirSelectorSubida(${doc.index})">📤 Subir Archivo</button>
          </div>
        </div>
        
        <div class="timeline-node-qr" id="qr-container-${doc.index}" onclick="expandirQr(${doc.index})" title="Ver Código QR Ampliado">
        </div>
      </div>
    `;

    container.appendChild(node);

    setTimeout(() => {
      const qrEl = document.getElementById(`qr-container-${doc.index}`);
      if (qrEl) {
        try {
          new QRCode(qrEl, {
            text: `https://cej.pj.gob.pe/consulta/documento?exp=01452-2026&doc=${doc.index}`,
            width: 80,
            height: 80,
            colorDark : "#0f2a4a",
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.H
          });
        } catch (e) {
          qrEl.innerHTML = `<svg viewBox="0 0 100 100" width="80" height="80" style="color: #0f2a4a"><rect width="100" height="100" fill="white"/><path d="M10,10 h30 v30 h-30 z M20,20 h10 v10 h-10 z M60,10 h30 v30 h-30 z M70,20 h10 v10 h-10 z M10,60 h30 v30 h-30 z M20,70 h10 v10 h-10 z M50,50 h10 v10 h-10 z M70,50 h20 v10 h-20 z M50,70 h20 v20 h-20 z M80,80 h10 v10 h-10 z" fill="currentColor"/></svg>`;
        }
      }
    }, 100);
  });
}

// ==========================================
// SUBIDA MANUAL DE ARCHIVOS
// ==========================================
let indexDocDestinoSubida = null;

function abrirSelectorSubida(index) {
  indexDocDestinoSubida = index;
  const fileInput = document.getElementById("globalTimelineFileInput");
  fileInput.click();
}

function procesarSubidaArchivo(event) {
  const file = event.target.files[0];
  if (!file || indexDocDestinoSubida === null) return;

  const fechaActual = new Date().toLocaleDateString('es-PE');
  const blobUrl = URL.createObjectURL(file); // Create lightweight, secure Blob URL

  // Helper function to complete upload
  const finalizarSubida = () => {
    // Si es un documento del tipo resolución, simular la generación de una notificación SINOE asociada
    const docMeta = DOCUMENTOS_EXPEDIENTE.find(d => d.index === indexDocDestinoSubida);
    if (docMeta && docMeta.type === 'resolucion') {
      crearNotificacionSinoeSimulada(docMeta, fechaActual);
    }

    agregarMensajeAsvij(`*AsViJ se alegra y salta* 🐹 ¡Documento cargado en el Casillero N° ${indexDocDestinoSubida}! Archivo: **${file.name}**. Ya puedes visualizarlo.`);

    renderTimeline();
    renderNotifications();
    
    // Save to IndexedDB and state
    dbHelper.saveFile("timeline_" + indexDocDestinoSubida, file);
    dbHelper.saveState("FILES_CARGADOS", FILES_CARGADOS);
    dbHelper.saveState("DOCUMENTOS_EXPEDIENTE", DOCUMENTOS_EXPEDIENTE);
    dbHelper.saveState("NOTIFICACIONES_CASILLA", NOTIFICACIONES_CASILLA);
    
    document.getElementById("globalTimelineFileInput").value = "";
    indexDocDestinoSubida = null;
  };

  if (file.type.startsWith("text/") || file.name.toLowerCase().endsWith(".txt")) {
    const reader = new FileReader();
    reader.onload = function(e) {
      FILES_CARGADOS[indexDocDestinoSubida] = {
        name: file.name,
        type: file.type,
        size: file.size,
        fechaCarga: fechaActual,
        blobUrl: blobUrl,
        textContent: e.target.result // Store decoded UTF-8 text content
      };
      finalizarSubida();
    };
    reader.readAsText(file, "UTF-8"); // Read directly as text with correct encoding
  } else {
    FILES_CARGADOS[indexDocDestinoSubida] = {
      name: file.name,
      type: file.type,
      size: file.size,
      fechaCarga: fechaActual,
      blobUrl: blobUrl
    };
    finalizarSubida();
  }
}

// Función para simular la llegada de una Cédula de Notificación SINOE al subir una resolución
function crearNotificacionSinoeSimulada(doc, fecha) {
  const randomIdDemandante = "CED-2026-" + Math.floor(100000 + Math.random() * 900000);
  const randomIdDemandado = "CED-2026-" + Math.floor(100000 + Math.random() * 900000);

  // Se notifican a ambas partes
  NOTIFICACIONES_CASILLA.push(
    { id: randomIdDemandante, resolutionIndex: doc.index, resolutionTitle: doc.title, recipient: "demandante", sendDate: fecha, receivedDate: fecha, status: "Entregado" },
    { id: randomIdDemandado, resolutionIndex: doc.index, resolutionTitle: doc.title, recipient: "demandado", sendDate: fecha, receivedDate: fecha, status: "Entregado" }
  );
}

// ==========================================
// SUBIDA MANUAL DE NOTIFICACIONES (NUEVO)
// ==========================================
function abrirSelectorSubidaNotif() {
  document.getElementById("notifUploadTitle").value = "Cédula de Notificación de Escrito";
  document.getElementById("notifUploadRecipient").value = "demandante";
  document.getElementById("uploadNotifModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function cerrarModalSubidaNotif() {
  document.getElementById("uploadNotifModal").classList.add("hidden");
  document.body.style.overflow = "auto";
}

function activarSelectorArchivoNotif() {
  const title = document.getElementById("notifUploadTitle").value.trim();
  if (!title) {
    alert("Por favor, ingrese el acto notificado (título).");
    return;
  }
  document.getElementById("globalNotifFileInput").click();
}

function procesarSubidaArchivoNotif(event) {
  const file = event.target.files[0];
  if (!file) return;

  const title = document.getElementById("notifUploadTitle").value.trim() || "Cédula de Notificación";
  const recipient = document.getElementById("notifUploadRecipient").value;
  const fechaActual = new Date().toLocaleDateString('es-PE');
  const blobUrl = URL.createObjectURL(file);
  const randomId = "CED-USR-" + Math.floor(100000 + Math.random() * 900000);

  const finalizarSubidaNotif = () => {
    // Add entry to notifications list (at the top)
    NOTIFICACIONES_CASILLA.unshift({
      id: randomId,
      resolutionIndex: null,
      resolutionTitle: title.toUpperCase(),
      recipient: recipient,
      sendDate: fechaActual,
      receivedDate: fechaActual,
      status: "Entregado",
      isCustom: true
    });

    agregarMensajeAsvij(`*AsViJ se alegra y aplaude* 🐹 ¡Nueva Cédula de Notificación cargada en el SINOE! ID: **${randomId}**. Destinatario: **${recipient === 'demandante' ? 'Hugo Duran' : 'Consorcio San Vicente'}**. Archivo: **${file.name}**.`);

    cerrarModalSubidaNotif();
    renderNotifications();
    
    // Save to IndexedDB and state
    dbHelper.saveFile("notif_" + randomId, file);
    dbHelper.saveState("NOTIFICACIONES_CASILLA", NOTIFICACIONES_CASILLA);
    dbHelper.saveState("FILES_NOTIFICACIONES_CARGADOS", FILES_NOTIFICACIONES_CARGADOS);

    document.getElementById("globalNotifFileInput").value = "";
  };

  if (file.type.startsWith("text/") || file.name.toLowerCase().endsWith(".txt")) {
    const reader = new FileReader();
    reader.onload = function(e) {
      FILES_NOTIFICACIONES_CARGADOS[randomId] = {
        name: file.name,
        type: file.type,
        size: file.size,
        fechaCarga: fechaActual,
        blobUrl: blobUrl,
        textContent: e.target.result
      };
      finalizarSubidaNotif();
    };
    reader.readAsText(file, "UTF-8");
  } else {
    FILES_NOTIFICACIONES_CARGADOS[randomId] = {
      name: file.name,
      type: file.type,
      size: file.size,
      fechaCarga: fechaActual,
      blobUrl: blobUrl
    };
    finalizarSubidaNotif();
  }
}

// ==========================================
// QR CODE EXPANSION
// ==========================================
function expandirQr(index) {
  const doc = DOCUMENTOS_EXPEDIENTE.find(d => d.index === index);
  if (!doc) return;

  alert(`Código QR Oficial del Expediente\nDocumento: N° ${index} - ${doc.title}\nID de Firma Digital: PJ-SIG-2026-PUNO-${String(index).padStart(4, '0')}\n\nEste código QR contiene la firma digital criptográfica de la Corte Superior de Justicia de Puno.`);
}

// ==========================================
// VISOR DE DOCUMENTOS JUDICIALES
// ==========================================
function visualizarDocumento(index) {
  const doc = DOCUMENTOS_EXPEDIENTE.find(d => d.index === index);
  if (!doc) return;

  documentoActualEnVisor = doc;

  const modal = document.getElementById("docViewerModal");
  const vIndex = document.getElementById("viewerDocIndex");
  const vTitle = document.getElementById("viewerDocTitle");
  const vContent = document.getElementById("legalDocumentContent");

  vIndex.textContent = `N° ${String(doc.index).padStart(2, '0')}`;
  vTitle.textContent = doc.title;

  vContent.innerHTML = "";
  vContent.className = "legal-document"; // Reset default legal document style
  modal.classList.remove("custom-file-active");

  if (FILES_CARGADOS[doc.index]) {
    const customFile = FILES_CARGADOS[doc.index];
    modal.classList.add("custom-file-active");
    vContent.classList.add("custom-preview");
    
    if (customFile.type.startsWith("image/")) {
      vContent.innerHTML = `
        <div class="custom-file-preview text-center" style="font-family: 'Outfit', sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; box-sizing: border-box;">
          <p class="text-bold" style="margin-bottom: 20px; color: #fff;">Visualización de Archivo de Imagen Cargado</p>
          <img src="${customFile.blobUrl}" alt="${customFile.name}" style="max-width:100%; max-height: 600px; border:3px solid #fff; box-shadow: var(--shadow-lg); border-radius: var(--border-radius-sm);">
          <p style="color: #cbd5e0; margin-top: 15px; font-size: 0.85rem;">${customFile.name} (${(customFile.size/1024).toFixed(1)} KB)</p>
        </div>
      `;
    } else if (customFile.type === "application/pdf" || customFile.name.toLowerCase().endsWith(".pdf")) {
      vContent.innerHTML = `
        <div class="custom-file-preview" style="font-family: 'Outfit', sans-serif; height: 100%; display: flex; flex-direction: column;">
          <p class="text-bold text-center" style="margin-bottom: 10px; color: #fff;">Visualización de Archivo PDF Cargado</p>
          <object data="${customFile.blobUrl}" type="application/pdf" style="width: 100%; height: calc(100vh - 280px); min-height: 600px; border: none; border-radius: var(--border-radius-md); box-shadow: var(--shadow-lg);">
            <iframe src="${customFile.blobUrl}" style="width: 100%; height: 100%; border: none; border-radius: var(--border-radius-md);">
              <div style="color: #fff; padding: 20px; text-align: center;">Este navegador no soporta la visualización de PDFs. Por favor descargue el archivo para verlo.</div>
            </iframe>
          </object>
          <p style="color: #cbd5e0; margin-top: 10px; font-size: 0.85rem; text-align: center;">${customFile.name} (${(customFile.size/1024).toFixed(1)} KB)</p>
        </div>
      `;
    } else if (customFile.type.startsWith("text/") || customFile.name.toLowerCase().endsWith(".txt")) {
      const textContent = customFile.textContent || "Archivo de texto vacío.";
      const escapedText = textContent
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

      vContent.innerHTML = `
        <div class="custom-file-preview" style="font-family: 'Outfit', sans-serif; height: 100%; padding: 20px; display: flex; flex-direction: column; color: #fff; box-sizing: border-box;">
          <p class="text-bold text-center" style="margin-bottom: 15px;">Contenido del Archivo de Texto Cargado</p>
          <pre style="background: #1e1e1e; color: #d4d4d4; padding: 20px; border: 1px solid #4a5568; border-radius: var(--border-radius-md); text-align: left; white-space: pre-wrap; font-family: 'Courier New', monospace; font-size: 0.95rem; flex: 1; min-height: 500px; max-height: calc(100vh - 320px); overflow-y: auto; box-shadow: var(--shadow-lg); line-height: 1.5;">${escapedText}</pre>
          <p style="color: #cbd5e0; margin-top: 10px; font-size: 0.85rem; text-align: center;">${customFile.name} (${(customFile.size/1024).toFixed(1)} KB)</p>
        </div>
      `;
    } else {
      vContent.className = "legal-document"; // Use document card for error preview
      modal.classList.remove("custom-file-active");
      vContent.innerHTML = `
        <div class="custom-file-preview text-center" style="font-family:'Outfit', sans-serif; padding:60px 20px;">
          <span style="font-size:4rem; display:block; margin-bottom:20px;">📄</span>
          <h3 style="margin-bottom:10px; color:var(--color-primary);">${customFile.name}</h3>
          <p style="color:var(--color-text-light); margin-bottom:30px;">Archivo cargado (Tipo: ${customFile.type || "Desconocido"} | Tamaño: ${(customFile.size/1024).toFixed(1)} KB)</p>
          <div style="background-color:#edf2f7; padding:20px; border-radius:var(--border-radius-md); max-width:420px; margin: 0 auto; text-align:left; margin-bottom: 25px;">
            <p><strong>Estado:</strong> Cargado correctamente.</p>
            <p><strong>Fecha de Carga:</strong> ${customFile.fechaCarga}</p>
            <p><strong>Vista previa no disponible:</strong> Este tipo de archivo (.${customFile.name.split('.').pop()}) no se puede previsualizar directamente.</p>
          </div>
          <button class="btn-primary" onclick="descargarDocumentoActual()">📥 Descargar Archivo</button>
        </div>
      `;
    }
  } else if (doc.content) {
    vContent.innerHTML = doc.content;
  } else {
    // ESTADO VACÍO INTERACTIVO
    vContent.innerHTML = `
      <div class="custom-file-preview text-center" style="font-family:'Outfit', sans-serif; padding:80px 20px; line-height: 1.6;">
        <span style="font-size:4rem; display:block; margin-bottom:20px;">📭</span>
        <h3 style="margin-bottom:10px; color:var(--color-primary);">${doc.title}</h3>
        <p style="color:var(--color-text-light); margin-bottom:30px; font-size: 0.95rem; max-width: 480px; margin-left: auto; margin-right: auto;">
          Este casillero procesal está vacío. Aún no se ha cargado el documento oficial correspondiente.
        </p>
        <button class="btn-primary" onclick="abrirSelectorSubida(${doc.index})">📤 Cargar Archivo Judicial</button>
      </div>
    `;
  }

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function cerrarModalDocumento() {
  const modal = document.getElementById("docViewerModal");
  modal.classList.add("hidden");
  modal.classList.remove("custom-file-active");
  document.body.style.overflow = "auto";
  documentoActualEnVisor = null;
}

function imprimirDocumentoActual() {
  window.print();
}

function descargarDocumentoActual() {
  if (!documentoActualEnVisor) return;

  const doc = documentoActualEnVisor;
  
  if (doc.isNotif) {
    if (FILES_NOTIFICACIONES_CARGADOS[doc.index]) {
      const custom = FILES_NOTIFICACIONES_CARGADOS[doc.index];
      const link = document.createElement("a");
      link.href = custom.blobUrl;
      link.download = custom.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const tituloDoc = doc.title.replace(/\s+/g, "_");
      const textoDoc = document.getElementById("legalDocumentContent").innerText;
      
      const blob = new Blob([textoDoc], { type: "text/plain;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${tituloDoc}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  } else if (FILES_CARGADOS[doc.index]) {
    const custom = FILES_CARGADOS[doc.index];
    const link = document.createElement("a");
    link.href = custom.blobUrl;
    link.download = custom.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else if (doc.content) {
    const tituloDoc = doc.title.replace(/\s+/g, "_");
    const textoDoc = document.getElementById("legalDocumentContent").innerText;
    
    const blob = new Blob([textoDoc], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `CEJ_EXP_01452_DOC_${String(doc.index).padStart(2, '0')}_${tituloDoc}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else {
    alert("No hay ningún contenido cargado en este casillero para descargar.");
  }
}

// ==========================================
// CENTRAL DE NOTIFICACIONES (SINOE)
// ==========================================
function renderNotifications() {
  const grid = document.getElementById("notificationsGrid");
  if (!grid) return;

  grid.innerHTML = "";

  const filteredNotifs = NOTIFICACIONES_CASILLA.filter((n) => {
    if (currentNotifFilter === 'all') return true;
    return n.recipient === currentNotifFilter;
  });

  const unreadCount = NOTIFICACIONES_CASILLA.filter(n => n.status === 'Entregado').length;
  const badge = document.getElementById("notifBadgeCount");
  if (badge) {
    badge.textContent = unreadCount;
    if (unreadCount === 0) {
      badge.style.display = 'none';
    } else {
      badge.style.display = 'inline-block';
    }
  }

  if (filteredNotifs.length === 0) {
    grid.innerHTML = `
      <div class="text-center" style="grid-column: 1/-1; padding: 40px; color: var(--color-text-light);">
        <span style="font-size: 3rem; display:block; margin-bottom: 10px;">📬</span>
        <p>No se encontraron notificaciones electrónicas. Cargue resoluciones en la línea de tiempo para simular la llegada de nuevas cédulas SINOE.</p>
      </div>
    `;
    return;
  }

  filteredNotifs.forEach((n) => {
    const card = document.createElement("div");
    card.className = `notification-card`;
    if (n.status === 'Entregado') card.classList.add("unread");

    const targetLabel = n.recipient === 'demandante' ? 'Demandante (Actor)' : 'Demandado (Opositor)';
    const targetClass = n.recipient === 'demandante' ? 'demandante' : 'demandado';

    card.innerHTML = `
      <div class="notif-card-header">
        <span class="notif-stamp">Nro. ${n.id}</span>
        <span class="notif-badge-target ${targetClass}">${targetLabel}</span>
      </div>
      <div class="notif-card-body">
        <h4>CÉDULA DE NOTIFICACIÓN ELECTRÓNICA</h4>
        <p class="notif-card-detail"><strong>Notificado a:</strong> ${n.recipient === 'demandante' ? 'Carlos Fernando Quispe Condori' : 'Consorcio Constructor San Vicente'}</p>
        <p class="notif-card-detail"><strong>Acto Notificado:</strong> ${n.resolutionTitle} del expediente laboral.</p>
      </div>
      <div class="notif-card-footer">
        <span class="notif-date">Enviado: ${n.sendDate} | Recibido: ${n.receivedDate}</span>
        <button class="btn-notif-action" onclick="visualizarNotificacion('${n.id}')">Ver Cédula ➡️</button>
      </div>
    `;

    grid.appendChild(card);
  });
}

function filterNotifications(filterType) {
  currentNotifFilter = filterType;
  
  document.getElementById("btnFilterNotifAll").classList.remove("active");
  document.getElementById("btnFilterNotifDem").classList.remove("active");
  document.getElementById("btnFilterNotifDep").classList.remove("active");

  if (filterType === 'all') document.getElementById("btnFilterNotifAll").classList.add("active");
  if (filterType === 'demandante') document.getElementById("btnFilterNotifDem").classList.add("active");
  if (filterType === 'demandado') document.getElementById("btnFilterNotifDep").classList.add("active");

  renderNotifications();
}

function marcarNotificacionesComoLeidas() {
  NOTIFICACIONES_CASILLA.forEach(n => {
    if (n.status === 'Entregado') {
      n.status = 'Leído';
    }
  });
  renderNotifications();
}

function visualizarNotificacion(notifId) {
  const notif = NOTIFICACIONES_CASILLA.find(n => n.id === notifId);
  if (!notif) return;

  const modal = document.getElementById("docViewerModal");
  const vIndex = document.getElementById("viewerDocIndex");
  const vTitle = document.getElementById("viewerDocTitle");
  const vContent = document.getElementById("legalDocumentContent");

  vIndex.textContent = `SINOE`;
  vTitle.textContent = notif.resolutionTitle || `CÉDULA DE NOTIFICACIÓN N° ${notif.id}`;

  vContent.className = "legal-document"; // Reset default style and remove custom preview settings
  modal.classList.remove("custom-file-active");

  if (FILES_NOTIFICACIONES_CARGADOS[notif.id]) {
    const customFile = FILES_NOTIFICACIONES_CARGADOS[notif.id];
    modal.classList.add("custom-file-active");
    vContent.classList.add("custom-preview");
    
    if (customFile.type.startsWith("image/")) {
      vContent.innerHTML = `
        <div class="custom-file-preview text-center" style="font-family: 'Outfit', sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; box-sizing: border-box;">
          <p class="text-bold" style="margin-bottom: 20px; color: #fff;">Visualización de Archivo de Imagen Cargado (Notificación)</p>
          <img src="${customFile.blobUrl}" alt="${customFile.name}" style="max-width:100%; max-height: 600px; border:3px solid #fff; box-shadow: var(--shadow-lg); border-radius: var(--border-radius-sm);">
          <p style="color: #cbd5e0; margin-top: 15px; font-size: 0.85rem;">${customFile.name} (${(customFile.size/1024).toFixed(1)} KB)</p>
        </div>
      `;
    } else if (customFile.type === "application/pdf" || customFile.name.toLowerCase().endsWith(".pdf")) {
      vContent.innerHTML = `
        <div class="custom-file-preview" style="font-family: 'Outfit', sans-serif; height: 100%; display: flex; flex-direction: column;">
          <p class="text-bold text-center" style="margin-bottom: 10px; color: #fff;">Visualización de Archivo PDF Cargado (Notificación)</p>
          <object data="${customFile.blobUrl}" type="application/pdf" style="width: 100%; height: calc(100vh - 280px); min-height: 600px; border: none; border-radius: var(--border-radius-md); box-shadow: var(--shadow-lg);">
            <iframe src="${customFile.blobUrl}" style="width: 100%; height: 100%; border: none; border-radius: var(--border-radius-md);">
              <div style="color: #fff; padding: 20px; text-align: center;">Este navegador no soporta la visualización de PDFs. Por favor descargue el archivo para verlo.</div>
            </iframe>
          </object>
          <p style="color: #cbd5e0; margin-top: 10px; font-size: 0.85rem; text-align: center;">${customFile.name} (${(customFile.size/1024).toFixed(1)} KB)</p>
        </div>
      `;
    } else if (customFile.type.startsWith("text/") || customFile.name.toLowerCase().endsWith(".txt")) {
      const textContent = customFile.textContent || "Archivo de texto vacío.";
      const escapedText = textContent
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

      vContent.innerHTML = `
        <div class="custom-file-preview" style="font-family: 'Outfit', sans-serif; height: 100%; padding: 20px; display: flex; flex-direction: column; color: #fff; box-sizing: border-box;">
          <p class="text-bold text-center" style="margin-bottom: 15px;">Contenido del Archivo de Texto Cargado (Notificación)</p>
          <pre style="background: #1e1e1e; color: #d4d4d4; padding: 20px; border: 1px solid #4a5568; border-radius: var(--border-radius-md); text-align: left; white-space: pre-wrap; font-family: 'Courier New', monospace; font-size: 0.95rem; flex: 1; min-height: 500px; max-height: calc(100vh - 320px); overflow-y: auto; box-shadow: var(--shadow-lg); line-height: 1.5;">${escapedText}</pre>
          <p style="color: #cbd5e0; margin-top: 10px; font-size: 0.85rem; text-align: center;">${customFile.name} (${(customFile.size/1024).toFixed(1)} KB)</p>
        </div>
      `;
    } else {
      vContent.className = "legal-document";
      modal.classList.remove("custom-file-active");
      vContent.innerHTML = `
        <div class="custom-file-preview text-center" style="font-family:'Outfit', sans-serif; padding:60px 20px;">
          <span style="font-size:4rem; display:block; margin-bottom:20px;">📄</span>
          <h3 style="margin-bottom:10px; color:var(--color-primary);">${customFile.name}</h3>
          <p style="color:var(--color-text-light); margin-bottom:30px;">Archivo cargado (Tipo: ${customFile.type || "Desconocido"} | Tamaño: ${(customFile.size/1024).toFixed(1)} KB)</p>
          <div style="background-color:#edf2f7; padding:20px; border-radius:var(--border-radius-md); max-width:420px; margin: 0 auto; text-align:left; margin-bottom: 25px;">
            <p><strong>Estado:</strong> Cargado correctamente.</p>
            <p><strong>Fecha de Carga:</strong> ${customFile.fechaCarga}</p>
            <p><strong>Vista previa no disponible:</strong> Este tipo de archivo (.${customFile.name.split('.').pop()}) no se puede previsualizar directamente.</p>
          </div>
          <button class="btn-primary" onclick="descargarDocumentoActual()">📥 Descargar Archivo</button>
        </div>
      `;
    }
  } else {
    vContent.innerHTML = generarTextoCedulaNotificacion(notif);
  }

  // Set as current document in viewer for download / printing
  documentoActualEnVisor = {
    index: notif.id,
    title: notif.resolutionTitle || `CÉDULA DE NOTIFICACIÓN N° ${notif.id}`,
    isNotif: true
  };

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function generarTextoCedulaNotificacion(notif) {
  const destinatarioNombre = notif.recipient === 'demandante' ? 'CARLOS FERNANDO QUISPE CONDORI' : 'CONSORCIO CONSTRUCTOR SAN VICENTE';
  const casillaElec = notif.recipient === 'demandante' ? '45892' : '10849';
  const domicilioProcesal = notif.recipient === 'demandante' ? 'Jr. Lampa N° 340, Barrio Porteño, Puno' : 'Jr. Deustua N° 782, Cercado, Puno';
  const resolucionAsociada = notif.resolutionTitle;
  
  const docAsociado = DOCUMENTOS_EXPEDIENTE.find(d => d.index === notif.resolutionIndex);
  const fechaResolucion = docAsociado ? docAsociado.date : notif.sendDate;

  return `
    <div class="doc-watermark" style="font-size: 3.5rem;">CÉDULA SINOE</div>
    <div class="doc-header">
      <span class="doc-logo-txt">PODER JUDICIAL DEL PERÚ • CASILLA ELECTRÓNICA SINOE</span>
      <span class="doc-logo-txt">NOTIFICACIONES</span>
    </div>
    
    <div class="doc-title" style="margin-top: 30px; font-size: 1.1rem; text-decoration: underline; font-family: 'Courier New', Courier, monospace;">
      CÉDULA DE NOTIFICACIÓN ELECTRÓNICA N° ${notif.id}-2026-JR-LA
    </div>

    <table class="doc-meta-table" style="margin-bottom: 30px; font-family: 'Courier New', Courier, monospace;">
      <tr>
        <td class="label">EXPEDIENTE NRO:</td>
        <td>01452-2026-0-2101-JR-LA-01</td>
      </tr>
      <tr>
        <td class="label">DESTINATARIO:</td>
        <td style="font-weight: bold;">${destinatarioNombre}</td>
      </tr>
      <tr>
        <td class="label">CASILLA ELECTRÓNICA:</td>
        <td style="font-weight: bold;">${casillaElec}</td>
      </tr>
      <tr>
        <td class="label">DOMICILIO PROCESAL:</td>
        <td>${domicilioProcesal}</td>
      </tr>
      <tr>
        <td class="label">ÓRGANO JURISDICCIONAL:</td>
        <td>1° Juzgado Especializado de Trabajo - Sede Puno</td>
      </tr>
      <tr>
        <td class="label">ACTO A NOTIFICAR:</td>
        <td style="font-weight: bold;">${resolucionAsociada} (Fecha de acto: ${fechaResolucion})</td>
      </tr>
      <tr>
        <td class="label">FOLIOS ANEXOS:</td>
        <td>Copia de Resolución (02 folios)</td>
      </tr>
    </table>

    <div class="doc-body-section" style="font-family: 'Courier New', Courier, monospace; font-size: 0.95rem;">
      <p class="doc-paragraph" style="text-indent: 40px; margin-bottom: 16px;">
        Por la presente, queda usted debidamente notificado con la resolución judicial expedida en los seguidos por don CARLOS FERNANDO QUISPE CONDORI contra el CONSORCIO CONSTRUCTOR SAN VICENTE sobre Reposición Laboral.
      </p>
      <p class="doc-paragraph" style="text-indent: 40px; margin-bottom: 16px;">
        La notificación se hace efectiva a su casilla electrónica SINOE asignada por el Poder Judicial del Perú, de conformidad con la Ley N° 30229 y las directivas de digitalización del expediente judicial electrónico.
      </p>
      <br>
      <div style="background-color: #f7fafc; border: 1px dashed #cbd5e0; padding: 15px; border-radius: 4px; font-family: sans-serif; font-size: 0.8rem; line-height: 1.4; color: #2d3748;">
        <strong>SINOE - REGISTRO DE NOTIFICACIÓN ELECTRÓNICA:</strong><br>
        • ID de Cédula: SINOE-${notif.id}<br>
        • Remitente: Central de Notificaciones de la Corte de Puno<br>
        • Destinatario SINOE: Casilla Electrónica N° ${casillaElec}<br>
        • Fecha de Envío de Cédula: ${notif.sendDate} a las 08:30:00 hrs<br>
        • Fecha de Recepción y Depósito: ${notif.receivedDate} a las 09:12:35 hrs<br>
        • Firma Digital: MÓDULO DE FIRMAS SINOE - PODER JUDICIAL DEL PERÚ
      </div>
    </div>

    <div class="doc-footer-signatures" style="margin-top: 60px;">
      <div class="signature-box">
        <div class="signature-line" style="width: 280px; font-family: 'Courier New', Courier, monospace;">
          CENTRAL DE NOTIFICACIONES ELECTRÓNICAS<br>
          <strong>Corte Superior de Justicia de Puno</strong><br>
          Notificación Oficial Automatizada SINOE
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// CONSULTA FICHA RENIEC
// ==========================================
function buscarEnReniec() {
  const query = document.getElementById("reniecDniSearch").value.trim();
  const emptyState = document.getElementById("reniecEmptyState");
  const bioCard = document.getElementById("reniecBiometricCard");

  if (!query) {
    alert("Por favor ingrese un número de DNI.");
    return;
  }

  let matchData = null;
  const isEightDigitDni = /^\d{8}$/.test(query);
  
  if (MOCK_RENIEC[query]) {
    matchData = JSON.parse(JSON.stringify(MOCK_RENIEC[query]));
  } else {
    const queryUpper = query.toUpperCase();
    const keyMatch = Object.keys(MOCK_RENIEC).find(key => {
      const p = MOCK_RENIEC[key];
      return p.nombres.includes(queryUpper) || p.apellidos.includes(queryUpper);
    });
    if (keyMatch) {
      matchData = JSON.parse(JSON.stringify(MOCK_RENIEC[keyMatch]));
    } else if (isEightDigitDni) {
      // Create a dynamic profile for Hugo Duran Almanza Aycaya with the searched DNI!
      matchData = {
        dni: query,
        apellidos: "DURAN ALMANZA AYCAYA",
        nombres: "HUGO",
        fechaNac: "24/10/1988",
        sexo: "MASCULINO",
        estadoCivil: "SOLTERO",
        direccion: "Jr. Lampa N° 340, Barrio Porteño, Puno",
        grupoVotacion: "018596",
        fechaEmision: "15/05/2021",
        foto: "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=150&auto=format&fit=crop&q=60",
        signature: "H. Duran A."
      };
    }
  }

  if (matchData) {
    emptyState.classList.add("hidden");
    bioCard.classList.remove("hidden");

    document.getElementById("bioDni").textContent = matchData.dni;
    document.getElementById("bioApellidos").textContent = matchData.apellidos;
    document.getElementById("bioNombres").textContent = matchData.nombres;
    document.getElementById("bioFechaNac").textContent = matchData.fechaNac;
    document.getElementById("bioSexo").textContent = matchData.sexo;
    document.getElementById("bioEstadoCivil").textContent = matchData.estadoCivil;
    document.getElementById("bioDireccion").textContent = matchData.direccion;
    document.getElementById("bioGrupoVotacion").textContent = matchData.grupoVotacion;
    document.getElementById("bioFechaEmision").textContent = matchData.fechaEmision;
    document.getElementById("bioSignature").textContent = matchData.signature;
    
    const photoEl = document.getElementById("bioPhoto");
    if (matchData.foto && matchData.foto.startsWith("http")) {
      photoEl.src = matchData.foto;
    } else if (matchData.foto === '👨‍⚖️') {
      photoEl.src = "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=60";
    } else {
      photoEl.src = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=60";
    }

  } else {
    alert("DNI no registrado o persona no encontrada en la base de datos de Puno.");
    emptyState.classList.remove("hidden");
    bioCard.classList.add("hidden");
  }
}

function fillReniecSearch(dni) {
  document.getElementById("reniecDniSearch").value = dni;
  buscarEnReniec();
}

// ==========================================
// ASISTENTE VIRTUAL ASVIJ (HÁMSTER CHATBOT)
// ==========================================
function toggleAsvijChat() {
  const chatBox = document.getElementById("asvijChatBox");
  chatBox.classList.toggle("hidden");

  if (!chatBox.classList.contains("hidden")) {
    document.getElementById("chatInputText").focus();
  }
}

function mostrarMensajeBienvenidaAsvij() {
  const chatMessages = document.getElementById("chatMessages");
  const bubbles = chatMessages.querySelectorAll(".chat-bubble.bot");
  if (bubbles.length === 1) {
    setTimeout(() => {
      agregarMensajeAsvij("🐹 *Acomoda sus lentes y te saluda* Hola. Veo que todos los 30 casilleros procesales del expediente están vacíos. ¡El sistema está listo para que subas los documentos del caso o me pidas que los cargue!");
    }, 500);
  }
}

function agregarMensajeAsvij(texto) {
  const chatMessages = document.getElementById("chatMessages");
  const botBubble = document.createElement("div");
  botBubble.className = "chat-bubble bot";
  botBubble.innerHTML = formatearTextoMarcadores(texto);
  chatMessages.appendChild(botBubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function enviarMensajeChat() {
  const inputEl = document.getElementById("chatInputText");
  const textoUsuario = inputEl.value.trim();
  if (!textoUsuario) return;

  inputEl.value = "";

  const chatMessages = document.getElementById("chatMessages");
  const userBubble = document.createElement("div");
  userBubble.className = "chat-bubble user";
  userBubble.textContent = textoUsuario;
  chatMessages.appendChild(userBubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  mostrarEfectoEscribiendoAsvij(() => {
    const respuesta = procesarPreguntaAsvij(textoUsuario);
    agregarMensajeAsvij(respuesta);
  });
}

function sendSuggestedMessage(texto) {
  document.getElementById("chatInputText").value = texto;
  enviarMensajeChat();
}

function mostrarEfectoEscribiendoAsvij(callback) {
  const chatMessages = document.getElementById("chatMessages");
  const typingBubble = document.createElement("div");
  typingBubble.className = "chat-bubble bot typing-indicator";
  typingBubble.innerHTML = "🐹 *AsViJ está buscando en el código de leyes...*";
  chatMessages.appendChild(typingBubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  setTimeout(() => {
    typingBubble.remove();
    callback();
  }, 1000 + Math.random() * 1000);
}

function procesarPreguntaAsvij(texto) {
  const q = texto.toLowerCase();

  if (q.includes("hola") || q.includes("buenos dias") || q.includes("buenas tardes")) {
    return "🐹 *Muerde una semilla* ¡Hola! Soy **AsViJ**. Veo que por ahora el expediente está limpio de documentos. ¿Qué deseas consultar sobre el orden procesal o cómo subir archivos?";
  }
  if (q.includes("quien eres") || q.includes("asvij") || q.includes("nombre")) {
    return "¡Soy **AsViJ**! 🐹 Tu Asistente Virtual Judicial hámster. Estoy listo para ayudarte a llevar el control del expediente a medida que carguemos los documentos.";
  }
  if (q.includes("hámster") || q.includes("hamster") || q.includes("mascota")) {
    return "🐹 *Acomoda sus bigotitos* ¡Soy un hámster judicial muy serio y veloz! Me encantan las semillas de girasol y redactar resoluciones impecables.";
  }
  if (q.includes("estado") || q.includes("como va") || q.includes("situacion")) {
    const totalCargados = Object.keys(FILES_CARGADOS).length;
    return `🐹 El expediente **N° 01452-2026** tiene actualmente **${totalCargados} de 30** documentos cargados. El resto de casilleros están listos y esperando a que los subas.`;
  }
  if (q.includes("documento") || q.includes("lista") || q.includes("30")) {
    return "La línea de tiempo está estructurada con **30 casilleros procesales vacíos** que representan el expediente laboral. 🐹 Puedes cargarlos haciendo clic en **'Subir Archivo'** en cada uno de ellos.";
  }
  if (q.includes("notificacion") || q.includes("casilla")) {
    const totalNotifs = NOTIFICACIONES_CASILLA.length;
    return `Actualmente tienes **${totalNotifs}** notificaciones en tu casilla SINOE. Cada vez que subas un documento del tipo **resolución** en la línea de tiempo, ¡simularé la llegada de su cédula de notificación correspondiente! 🐹📬`;
  }
  if (q.includes("ver") || q.includes("visualizar") || q.includes("abrir") || q.includes("mostrar") || q.includes("imprimir") || q.includes("descargar")) {
    return "¡Claro! 🐹 Para visualizar o ver cualquier documento, solo haz clic en el botón **'👁️ Visualizar'** del casillero correspondiente en la línea de tiempo. Si has subido tu propio archivo (Imagen, PDF o Texto), el visor interactivo te lo mostrará en pantalla completa de forma automática. También puedes imprimirlo o descargarlo usando los botones de la parte superior del visor.";
  }

  const respuestasDefecto = [
    "🐹 *Se rasca detrás de la orejita* Veo que ese casillero procesal está esperando ser llenado con su respectivo archivo. ¿Deseas que revisemos cómo va la carga de la Demanda Laboral?",
    "¡Por el poder judicial del mazo de hámster! ⚖️ Recuerda que puedes subir cualquier archivo (PDF, Word o Imagen) a cualquiera de los 30 casilleros del expediente.",
    "🐹 *Se sube a su rueda* Por ahora todos los documentos están limpios. Cuéntame, ¿qué documento del Drive deseas subir primero?"
  ];

  return respuestasDefecto[Math.floor(Math.random() * respuestasDefecto.length)];
}

function formatearTextoMarcadores(texto) {
  return texto
    .replace(/\*\*(.*?)\*\"/g, "<strong>$1</strong>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
}
