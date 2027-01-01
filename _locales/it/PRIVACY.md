# Informativa sulla privacy dell’estensione "Weather Please"

_Ultimo aggiornamento: 1 gennaio 2027_

Questa informativa spiega a quali dati accede l’estensione "Weather Please",
come li usa e protegge e quali scelte sono disponibili.

## 1. Informazioni che non raccogliamo

L’estensione non accede né raccoglie cronologia di navigazione, contenuti dei
siti visitati, contatti, file o identificatori pubblicitari. Non gestiamo server
che ricevono o conservano dati dell’account Google o di Google Calendar.

## 2. Geolocalizzazione e servizi di terze parti

Per il meteo locale, "Weather Please" usa la posizione del dispositivo
(latitudine e longitudine). Se neghi l’accesso, l’estensione non funzionerà. La
posizione viene inviata direttamente a servizi terzi per ottenere meteo e nome
del luogo; si applicano le loro informative:

- [Open-Meteo](https://open-meteo.com/en/terms)
- [Nominatim/OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy)

Nominatim converte le coordinate in un nome leggibile (geocodifica inversa). La
posizione viene trasmessa solo per queste richieste.

## 3. Dati utente Google e integrazione Calendar (facoltativa)

In Chrome puoi collegare l’account Google del profilo del browser in uso per
visualizzare i prossimi eventi quando apri una nuova scheda. L’estensione
richiede le autorizzazioni `openid` ed `email` per identificare il tuo account e
`calendar.events.readonly` per leggere gli eventi. Puoi usare tutte le funzioni
meteo senza collegare un calendario.

<a id="google-user-data-access"></a>

### 3.1 Dati utente Google a cui accediamo

Se colleghi un account, accediamo a:

- identificatore stabile e indirizzo e-mail del tuo account Google, usati per
  identificare e contrassegnare l’account nell’estensione,
- token di accesso OAuth di breve durata forniti da Chrome per consentire
  all’estensione di richiedere direttamente a Google i dati del tuo account e
  gli eventi del calendario,
- fino a 50 eventi del calendario principale per oggi e i sei giorni successivi:
  titolo, descrizione, inizio e fine, giornata intera, luogo, stato, tipo di
  evento, la tua risposta all’invito, identificatori e link originale di Google
  Calendar.

L’accesso è di sola lettura: l’estensione non può creare, modificare o eliminare
eventi o calendari.

<a id="google-user-data-use"></a>

### 3.2 Come usiamo i dati utente Google

Usiamo i dati del tuo account e i token di accesso solo per identificare
l’account e leggere il calendario. Usiamo i dati degli eventi solo per
visualizzare, filtrare, raggruppare e ordinare i prossimi eventi, eliminare i
duplicati e fornire un link agli eventi originali in Google Calendar.

I dati Google non sono usati per pubblicità, profilazione, decisioni creditizie
o di idoneità, né per sviluppare, migliorare o addestrare modelli generici di IA
o apprendimento automatico.

<a id="google-user-data-sharing"></a>

### 3.3 Condivisione, trasferimento e divulgazione

I dati viaggiano direttamente tra Google e l’estensione nel browser e non
raggiungono i nostri server. Non li vendiamo, affittiamo, condividiamo,
trasferiamo o divulghiamo a terzi, inserzionisti, data broker o altri utenti.
Non consentiamo a persone di leggerli.

<a id="google-user-data-protection"></a>

### 3.4 Archiviazione e protezione

Chrome gestisce l’accesso a Google, conserva i token di accesso in memoria e li
rinnova quando necessario. L’estensione non riceve mai la tua password Google né
un token di aggiornamento di Google. Le richieste a Google usano HTTPS/TLS.

L’estensione conserva i token di accesso di Google solo in memoria. Salva i
dettagli dei prossimi eventi, l’identificatore dell’account, l’indirizzo e-mail
e la categoria scelta nello spazio di archiviazione locale dell’estensione,
protetto dal profilo del browser e dal sistema operativo. I dettagli degli
eventi vengono salvati affinché una nuova scheda possa mostrarli subito mentre
verifica se ci sono modifiche. I dati utente di Google non compaiono nelle
analisi, nei rapporti di diagnostica o nei registri dell’applicazione.

<a id="google-user-data-retention"></a>

### 3.5 Conservazione ed eliminazione

Ogni volta che l’estensione carica i tuoi eventi, questi sostituiscono quelli
salvati in precedenza. Se scolleghi l’account nelle impostazioni
dell’estensione, le richieste al calendario si interrompono e gli eventi e i
dati dell’account salvati vengono eliminati. Se rimuovi l’estensione, viene
eliminato anche il suo spazio di archiviazione locale.

Puoi revocare l’accesso nelle
[connessioni dell’Account Google](https://myaccount.google.com/connections),
invalidando l’autorizzazione. Non conserviamo copie su server o backup.

### 3.6 Norme sui dati utente dei servizi API di Google

L’uso e il trasferimento dei dati ricevuti dalle API Google rispettano la
[Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy),
inclusi i requisiti di Utilizzo limitato.

## 4. Dati Microsoft Outlook (facoltativi)

Puoi collegare Outlook. L’autenticazione avviene direttamente con Microsoft
tramite OAuth 2.0; non vediamo né conserviamo la password. L’accesso è di sola
lettura. Gli eventi vengono ottenuti direttamente da Microsoft e salvati nel tuo
browser affinché una nuova scheda possa mostrarli subito. Non vengono trasmessi
ai nostri server né conservati su di essi. Anche i token sono salvati in locale.
Eventi e token vengono eliminati alla disconnessione. Puoi revocare l’accesso
anche da Microsoft. Si applica
l’[Informativa Microsoft](https://privacy.microsoft.com/privacystatement).

## 5. Uso di altre informazioni

La posizione serve solo a ottenere meteo locale e nome del luogo. Meteo,
impostazioni e cache della posizione possono essere conservati localmente per
velocizzare il caricamento e ricordare le preferenze.

## 6. Le tue scelte

Puoi negare la posizione, ma l’estensione non funzionerà. Le connessioni al
calendario sono completamente facoltative e revocabili in qualsiasi momento.

## 7. Modifiche

Possiamo aggiornare questa informativa. Le modifiche hanno effetto quando
pubblicate in questa pagina.

## 8. Contatti

Scrivi a [contact@weather-please.app](mailto:contact@weather-please.app).
