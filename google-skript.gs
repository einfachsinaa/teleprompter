// Teleprompter → Google Drive
// Nimmt die Story-Videos vom Teleprompter an und legt sie in
// Digital.mit.Maya / Stories Digital mit Maya / Eingang Teleprompter / <Story-Ordner>.
// Am Ende kommt eine fertig.json dazu: Daran erkennt Claude, dass die Story fertig ist.
//
// Einrichten: Code in script.google.com einfügen, Bereitstellen → Neue Bereitstellung →
// Web-App, „Ausführen als: Ich“, „Zugriff: Jeder“. Dann die Funktion verbinden() ausführen
// und den Link aus dem Protokoll auf dem Handy öffnen.

const ORDNER_ID = '1vbRGVAdzs1t6zf6Hfd0dD8kvomIV2hNI'; // Digital.mit.Maya
const STORY_ORDNER = 'Stories Digital mit Maya';
const EINGANG = 'Eingang Teleprompter';
const WEBAPP_URL = ''; // nur ausfüllen, falls verbinden() darum bittet

function schluessel_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('SCHLUESSEL');
  if (!k) {
    k = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    p.setProperty('SCHLUESSEL', k);
  }
  return k;
}

function holen_(eltern, name) {
  const it = eltern.getFoldersByName(name);
  return it.hasNext() ? it.next() : eltern.createFolder(name);
}

function eingang_() {
  const wurzel = DriveApp.getFolderById(ORDNER_ID);
  return holen_(holen_(wurzel, STORY_ORDNER), EINGANG);
}

function antwort_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return antwort_({ ok: true, dienst: 'teleprompter' });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== schluessel_()) return antwort_({ ok: false, fehler: 'Schlüssel falsch' });
    const name = String(d.ordner || '').replace(/[^\w\-]/g, '').slice(0, 90);
    if (!name) return antwort_({ ok: false, fehler: 'Ordner fehlt' });
    const ordner = holen_(eingang_(), name);

    if (d.aktion === 'teil') {
      const datei = String(d.datei || '').replace(/[^\w\-.]/g, '');
      if (!datei) return antwort_({ ok: false, fehler: 'Datei fehlt' });
      ordner.createFile(datei + '.teil' + ('00' + d.teil).slice(-3), d.daten, MimeType.PLAIN_TEXT);
      if (!d.letztes) return antwort_({ ok: true });
      const teile = [];
      const it = ordner.getFiles();
      while (it.hasNext()) {
        const f = it.next();
        if (f.getName().indexOf(datei + '.teil') === 0) teile.push(f);
      }
      teile.sort((a, b) => (a.getName() < b.getName() ? -1 : 1));
      const b64 = teile.map(f => f.getBlob().getDataAsString()).join('');
      const video = ordner.createFile(Utilities.newBlob(Utilities.base64Decode(b64), d.mime || 'video/mp4', datei));
      teile.forEach(t => t.setTrashed(true));
      return antwort_({ ok: true, id: video.getId() });
    }

    if (d.aktion === 'fertig') {
      const meta = d.meta || {};
      meta.hochgeladen = new Date().toISOString();
      ordner.createFile('fertig.json', JSON.stringify(meta, null, 1), MimeType.PLAIN_TEXT);
      return antwort_({ ok: true });
    }

    return antwort_({ ok: false, fehler: 'Unbekannte Aktion' });
  } catch (err) {
    return antwort_({ ok: false, fehler: String(err) });
  }
}

function verbinden() {
  const url = WEBAPP_URL || ScriptApp.getService().getUrl();
  if (!url || !/\/exec$/.test(url)) {
    Logger.log('Kopiere die Web-App-URL (endet auf /exec) aus „Bereitstellen → Bereitstellungen verwalten“, füge sie oben bei WEBAPP_URL zwischen die Anführungszeichen, speichere und führe verbinden() nochmal aus.');
    return;
  }
  eingang_();
  const s = Utilities.base64EncodeWebSafe(JSON.stringify({ u: url, k: schluessel_() })).replace(/=+$/, '');
  Logger.log('Fertig! Öffne diesen Link auf dem Handy (z. B. per WhatsApp an dich selbst schicken):\n\nhttps://einfachsinaa.github.io/teleprompter/#setup=' + s);
}
