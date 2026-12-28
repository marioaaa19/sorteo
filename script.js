// ======= CAMBIA SOLO ESTAS 3 LÍNEAS =======
const API = 'https://script.google.com/macros/s/AKfycbyYs3YqqTd74h9ZeC6WNp6LeLDBrE4jUxm7H3ePl0Jv3aC6qJGCGqX7dA4ZJrMdxyAP/exec';
const INSTAGRAM = 'aaa19mario';      // sin @
const NOMBRE = 'Mi menú organizado';      // nombre de tu servicio
// ==========================================

const CIERRE = new Date('2027-01-03T13:00:00+01:00'); // igual que en Code.gs
const $ = s => document.querySelector(s);
const form = $('#form');
const params = new URLSearchParams(location.search);

document.querySelectorAll('.marca').forEach(m => m.textContent = NOMBRE);
document.title = NOMBRE + ': sorteo de lanzamiento';
document.querySelectorAll('.insta').forEach(a => {
  a.textContent = '@' + INSTAGRAM;
  a.href = 'https://instagram.com/' + INSTAGRAM;
});

// ---------- Formulario: Instagram o WhatsApp ----------
form.ref.value = params.get('ref') || '';
if (params.get('via') === 'wa') form.via.value = 'wa';
function modo() {
  const wa = form.via.value === 'wa';
  $('#lUsuario').textContent = wa ? 'Tu nombre completo' : 'Tu usuario de Instagram';
  $('#lRef').textContent = wa ? 'Persona de referencia: nombre completo' : 'Quién te invitó';
  $('#ayuda').textContent = wa ? 'Pon tus dos apellidos para no confundirte con otra persona.' : 'Tienes que seguir la cuenta para poder ganar.';
  form.usuario.placeholder = wa ? 'Nombre y apellidos' : '@tunombre';
  form.usuario.pattern = wa ? '\\s*\\S+(\\s+\\S+)+\\s*' : '\\s*@?[A-Za-z0-9._]{1,30}\\s*';
  form.usuario.title = wa ? 'Escribe nombre y apellidos' : 'Tu usuario, sin espacios';
  form.usuario.autocapitalize = wa ? 'words' : 'none';
}
form.querySelectorAll('[name=via]').forEach(r => r.onchange = modo);
modo();

// ---------- Cuenta atrás ----------
function reloj() {
  const t = CIERRE - Date.now();
  if (t <= 0) {
    $('#cuenta').innerHTML = '<p class="cerrado">Sorteo cerrado. Resultado el domingo 3 a las 18:00.</p>';
    $('#registrar').hidden = true;
    return clearInterval(tic);
  }
  $('#d').textContent = Math.floor(t / 864e5);
  $('#h').textContent = Math.floor(t / 36e5) % 24;
  $('#m').textContent = Math.floor(t / 6e4) % 60;
  $('#s').textContent = Math.floor(t / 1e3) % 60;
}
const tic = setInterval(reloj, 1000);
reloj();

// ---------- Contadores generales ----------
function pinta(t) {
  if (!t || t.personas === undefined) return;
  $('#personas').textContent = t.personas;
  $('#total').textContent = t.participaciones;
}
const cargaTotales = () => document.hidden || fetch(API).then(r => r.json()).then(pinta).catch(() => {});
cargaTotales();
setInterval(cargaTotales, 60000);

// ---------- Registrarse y consultar ----------
async function pedir(boton, espera, peticion) {
  const antes = boton.textContent;
  boton.disabled = true; boton.textContent = espera; $('#error').textContent = '';
  try {
    const j = await (await peticion()).json();
    if (!j.ok) throw new Error(j.error);
    exito(j);
  } catch (err) {
    $('#error').textContent = err instanceof TypeError || err instanceof SyntaxError
      ? 'No hay conexión con el registro. Inténtalo de nuevo.' : err.message;
  }
  boton.disabled = false; boton.textContent = antes;
}
form.addEventListener('submit', e => {
  e.preventDefault();
  // URLSearchParams = petición simple, sin bloqueo CORS
  pedir($('#registrar'), 'Registrando…', () => fetch(API, {method: 'POST', body: new URLSearchParams(new FormData(form))}));
});
$('#consultar').onclick = e => {
  if (!form.usuario.reportValidity()) return;
  pedir(e.target, 'Buscando…', () => fetch(API + '?usuario=' + encodeURIComponent(form.usuario.value)));
};

function exito(j) {
  const wa = j.usuario.includes(' ');
  const url = `${location.origin}${location.pathname}?ref=${encodeURIComponent(j.usuario)}${wa ? '&via=wa' : ''}`;
  const texto = 'Sorteo de menús semanales ya resueltos. Apúntate con mi enlace:';
  const quien = wa ? j.usuario.replace(/(^| )\S/g, c => c.toUpperCase()) : '@' + j.usuario;
  form.hidden = true; $('#exito').hidden = false;
  $('#saludo').textContent = j.duplicado ? `${quien}, ya estabas dentro` : `${quien}, estás dentro`;
  $('#mOrg').textContent = j.org; $('#mDieta').textContent = j.dieta; $('#mRefs').textContent = j.refs;
  $('#siguiente').textContent = j.dieta
    ? 'Ya entras en el premio de Nutrición. Sigue compartiendo para sumar más.'
    : 'Envía tu enlace: con un registro desbloqueas el premio de Nutrición.';
  pinta(j.totales);
  $('#enlace').value = url;
  $('#whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(texto + ' ' + url);
  const copiar = async boton => {
    try { await navigator.clipboard.writeText(url); boton.textContent = 'Enlace copiado'; }
    catch { $('#enlace').select(); boton.textContent = 'Mantén pulsado el enlace para copiarlo'; }
  };
  $('#copiar').onclick = e => copiar(e.target);
  $('#historia').onclick = async e => {
    if (navigator.share) { try { await navigator.share({text: texto, url}); } catch {} }
    else copiar(e.target);
  };
  $('#participa').scrollIntoView();
}

// ---------- Foto y vídeo: si aún no los has subido, se ve el dibujo o el aviso ----------
const foto = $('.portada img');
if (foto.complete && !foto.naturalWidth) foto.remove(); else foto.onerror = () => foto.remove();
const v = $('video');
if (v.error || v.networkState === 3) v.remove(); else v.onerror = () => v.remove();
