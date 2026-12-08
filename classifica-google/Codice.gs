/**
 * LA GELATERIA AUTOMATICA — classifica online su Foglio Google
 *
 * Il Foglio ha due schede:
 *  - "Gruppi":    Codice gruppo | Attivo (SI/NO) | Note     <- si riempie DA SOLO: ogni codice nuovo usato da un
 *                 ragazzo viene aggiunto con SI. Per chiudere un gruppo scrivi NO nella seconda colonna.
 *  - "Punteggi":  Data | Gruppo | Nickname | Profitto | Tentativo   <- le scrive il gioco
 *
 * Il gioco chiama questo script con:
 *   ?azione=gruppo&codice=XXX                     -> il gruppo esiste ed è attivo?
 *   ?azione=salva&gruppo=XXX&nick=YYY&profitto=N&tentativo=N
 *   ?azione=classifica&gruppo=XXX                 -> miglior profitto di ogni nickname del gruppo
 *   ?azione=classifica&tipo=globale               -> classifica di tutti i gruppi insieme
 *
 * Chi gioca SENZA gruppo (codice speciale nel gioco, es. LIBERO) invia gruppo vuoto:
 * il punteggio viene salvato con la colonna Gruppo vuota e compare solo nella classifica globale.
 */
const FOGLIO_GRUPPI = 'Gruppi';
const FOGLIO_PUNTEGGI = 'Punteggi';
const INTEST_GRUPPI = ['Codice gruppo', 'Attivo (SI/NO)', 'Note'];
const INTEST_PUNTEGGI = ['Data', 'Gruppo', 'Nickname', 'Profitto', 'Tentativo'];
const PROFITTO_MASSIMO = 10000; // scarta punteggi impossibili

function doGet(e) {
  const p = (e && e.parameter) || {};
  let out;
  try {
    if (p.azione === 'gruppo') out = verificaGruppo(p.codice);
    else if (p.azione === 'salva') out = salva(p);
    else if (p.azione === 'classifica') out = p.tipo === 'globale' ? classifica(null) : classifica(p.gruppo);
    else out = { ok: false, errore: 'azione sconosciuta' };
  } catch (err) {
    out = { ok: false, errore: String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** Esegui questa funzione UNA volta per creare le due schede. */
function prepara() {
  const g = foglio(FOGLIO_GRUPPI, INTEST_GRUPPI);
  if (g.getLastRow() < 2) g.appendRow(['PROVA', 'SI', 'gruppo per provare il gioco']);
  foglio(FOGLIO_PUNTEGGI, INTEST_PUNTEGGI);
}

function norm(s) { return String(s == null ? '' : s).trim().toLowerCase(); }

// Evita che un nickname come "=SOMMA(...)" diventi una formula nel foglio.
function testoSicuro(s) {
  const t = String(s == null ? '' : s).trim();
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function foglio(nome, intestazioni) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.appendRow(intestazioni);
    sh.setFrozenRows(1);
  }
  return sh;
}

const LUNG_MAX_CODICE = 20;

// Il gruppo esiste ed è attivo? Restituisce il codice com'è scritto nel foglio, oppure null.
// Con crea = true, un codice nuovo (lettere, numeri, - e _) viene aggiunto da solo alla scheda Gruppi con SI:
// basta dire ai ragazzi «usate il codice CLASSE3B» e la classifica di quel gruppo nasce da sola.
function trovaGruppo(codice, crea) {
  const k = norm(codice);
  if (!k) return null;
  const sh = foglio(FOGLIO_GRUPPI, INTEST_GRUPPI);
  const cerca = () => {
    const righe = sh.getDataRange().getValues().slice(1);
    for (const r of righe) {
      const cod = String(r[0]).trim();
      if (cod && norm(cod) === k) return { cod: cod, attivo: norm(r[1]) !== 'no' };
    }
    return null;
  };
  let t = cerca();
  if (!t && crea) {
    const nuovo = String(codice).trim().toUpperCase();
    if (nuovo.length > LUNG_MAX_CODICE || !/^[A-Z0-9_-]+$/.test(nuovo)) return null;   // solo codici «puliti»
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      t = cerca();                                                   // nel frattempo può averlo creato un compagno
      if (!t) { sh.appendRow([nuovo, 'SI', 'creato in automatico il ' + Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM/yyyy')]); t = { cod: nuovo, attivo: true }; }
    } finally {
      lock.releaseLock();
    }
  }
  return t && t.attivo ? t.cod : null;
}

function verificaGruppo(codice) {
  const g = trovaGruppo(codice, true);
  return g ? { ok: true, codice: g } : { ok: false, errore: 'gruppo chiuso o codice non valido' };
}

function salva(p) {
  const senzaGruppo = norm(p.gruppo) === '';
  const g = senzaGruppo ? '' : trovaGruppo(p.gruppo, true);
  if (!senzaGruppo && !g) return { ok: false, errore: 'gruppo non trovato' };
  const nick = String(p.nick || '').trim().slice(0, 14);
  const profitto = Math.round(Number(p.profitto));
  if (!nick) return { ok: false, errore: 'nickname mancante' };
  if (!isFinite(profitto) || Math.abs(profitto) > PROFITTO_MASSIMO) return { ok: false, errore: 'punteggio non valido' };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    foglio(FOGLIO_PUNTEGGI, INTEST_PUNTEGGI)
      .appendRow([new Date(), g, testoSicuro(nick), profitto, Number(p.tentativo) || '']);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

// codice = null -> classifica globale (tutti i gruppi, anche quelli disattivati, più chi gioca senza gruppo)
function classifica(codice) {
  const globale = codice === null;
  const g = globale ? null : trovaGruppo(codice, true);
  if (!globale && !g) return { ok: false, errore: 'gruppo non trovato' };
  const righe = foglio(FOGLIO_PUNTEGGI, INTEST_PUNTEGGI).getDataRange().getValues().slice(1);
  const migliori = {};
  for (const r of righe) {
    const gruppo = String(r[1] == null ? '' : r[1]).trim();
    if (!globale && norm(gruppo) !== norm(g)) continue;
    const nick = String(r[2]).replace(/^'/, '');
    const pr = Number(r[3]);
    if (!norm(nick) || !isFinite(pr)) continue;
    const k = norm(gruppo) + '|' + norm(nick);   // stesso nickname in gruppi diversi = giocatori diversi
    if (!migliori[k]) migliori[k] = { nick: nick, gruppo: gruppo, best: pr, tentativi: 0 };
    migliori[k].tentativi++;
    if (pr > migliori[k].best) migliori[k].best = pr;
  }
  const lista = Object.keys(migliori).map(k => migliori[k]).sort((a, b) => b.best - a.best);
  return { ok: true, gruppo: globale ? null : g, righe: lista.slice(0, 100), totale: lista.length };
}
