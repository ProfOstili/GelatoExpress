# Classifica online con Foglio Google

Configurazione da fare **una volta sola**, circa 5 minuti.

## 1. Crea il Foglio e lo script
1. Vai su [sheets.google.com](https://sheets.google.com) e crea un foglio vuoto (es. "Gelateria – Classifica").
2. Menu **Estensioni → Apps Script**.
3. Cancella il codice che trovi, incolla tutto il contenuto di `Codice.gs` e premi 💾 **Salva**.
4. In alto scegli la funzione **`prepara`** e premi ▶ **Esegui**.
   Google chiede le autorizzazioni: accetta con il tuo account.
   Se compare "Google non ha verificato questa app", scegli **Avanzate → Vai a … (non sicura)**: lo script è tuo.
   Nel Foglio compaiono le schede **Gruppi** e **Punteggi**.

## 2. Pubblica lo script come app web
1. In Apps Script: **Esegui il deployment → Nuovo deployment**.
2. Tipo (⚙️): **App web**.
3. *Esegui come*: **Me**. *Chi ha accesso*: **Chiunque**.
4. Premi **Esegui il deployment** e copia l'**URL dell'app web** (finisce con `/exec`).

## 3. Collega il gioco
In `index.html`, nell'oggetto `CONFIG` in cima, incolla l'URL:

```js
classificaOnline: { url: 'https://script.google.com/macros/s/……/exec', timeoutMs: 8000 },
```

## Uso quotidiano: i gruppi
**Non serve creare niente in anticipo.** Basta dire ai ragazzi un codice, per esempio *«usate il codice CLASSE3B»*: il primo che lo usa crea il gruppo, che compare da solo nella scheda **Gruppi** con **SI** e la data. Tutti quelli che usano lo stesso codice finiscono nella stessa classifica.

| Codice gruppo | Attivo (SI/NO) | Note |
|---|---|---|
| CLASSE3B | SI | creato in automatico il 08/12/2026 |
| OPENDAY | SI | creato in automatico il 13/12/2026 |

- Il codice può contenere solo **lettere, numeri, - e _** (niente spazi), al massimo 20 caratteri. Maiuscole e minuscole non contano.
- Per **chiudere** un gruppo scrivi **NO** nella colonna "Attivo": nessuno può più entrarci (i punteggi già salvati restano nella classifica globale).
- Attenzione agli errori di battitura: «CLASE3B» diventa un gruppo diverso. Puoi cancellare la riga sbagliata o metterla a NO.
- I ragazzi scrivono nickname + codice gruppo (maiuscole/minuscole non contano).
- La classifica ha due schede: **👥 Gruppo** (solo i ragazzi dello stesso gruppo) e **🌍 Globale** (tutti, con il nome del gruppo accanto). Per ogni nickname conta il miglior profitto; lo stesso nickname in due gruppi diversi vale come due giocatori.
- **Giocare senza gruppo**: scrivi il codice speciale **`LIBERO`** (si cambia in `CONFIG.codiceSenzaGruppo` in `index.html`). Non serve aggiungerlo alla scheda Gruppi. Il punteggio viene salvato con la colonna Gruppo vuota e compare solo nella classifica globale. Sotto il campo "Codice gruppo" i ragazzi vedono l'avviso "Niente gruppo? Scrivi LIBERO e giochi da solo"; il codice non resta precompilato dopo la partita.
- Per togliere un nickname inappropriato basta cancellarne le righe nella scheda **Punteggi**.
- **Ogni volta che `Codice.gs` cambia** (come per i gruppi automatici), in Apps Script incolla il codice nuovo al posto del vecchio, salva e ripubblica: **Esegui il deployment → Gestisci deployment → ✏️ → Nuova versione**. L'URL resta lo stesso.

## Note
- **Senza internet** il gioco funziona lo stesso: la classifica è quella del PC e i punteggi vengono inviati alla partita successiva con la connessione.
- **Dati salvati**: solo nickname, gruppo, profitto, tentativo e data. Nel gioco c'è l'avviso "Non usare il tuo vero nome".
- Chi conosce l'URL dello script potrebbe inviare un punteggio finto: per un'attività di orientamento è un rischio accettabile, e i punteggi impossibili (oltre ±10.000 €) vengono comunque scartati.
- La classifica online funziona con il gioco aperto dal PC (doppio clic) o pubblicato su GitHub Pages. Nell'anteprima su claude.ai non funziona, perché lì i collegamenti esterni sono bloccati: la classifica resta locale.
