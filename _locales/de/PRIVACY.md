# Datenschutzrichtlinie für die Browsererweiterung „Weather Please“

_Letzte Aktualisierung: 1. Januar 2027_

Diese Richtlinie erläutert, auf welche Daten die Browsererweiterung „Weather
Please“ zugreift, wie sie diese Daten verwendet und schützt und welche
Wahlmöglichkeiten Sie haben.

## 1. Welche Daten wir nicht erfassen

Die Erweiterung greift nicht auf Ihren Browserverlauf, die Inhalte besuchter
Websites, Kontakte, Dateien oder Werbekennungen zu und erfasst diese nicht. Wir
betreiben keinen Server, der Daten Ihres Google-Kontos oder Google Kalenders
empfängt oder speichert.

## 2. Standortdaten und Drittanbieterdienste

Für lokale Wetterinformationen benötigt „Weather Please“ den Standort Ihres
Geräts (Breiten- und Längengrad). Wenn Sie den Zugriff ablehnen, funktioniert
die Erweiterung nicht.

Standortdaten werden direkt an Drittanbieterdienste gesendet, um Wetterdaten und
einen lesbaren Ortsnamen abzurufen. Es gelten deren eigene
Datenschutzrichtlinien:

- [Open-Meteo-Datenschutzrichtlinie](https://open-meteo.com/en/terms)
- [Nominatim-/OpenStreetMap-Datenschutzrichtlinie](https://osmfoundation.org/wiki/Privacy_Policy)

Nominatim wandelt Koordinaten in einen Ortsnamen um (Reverse Geocoding).
„Weather Please“ überträgt Standortdaten nur für diese Anfragen.

## 3. Google-Nutzerdaten und Kalenderintegration (optional)

In Chrome können Sie das Google-Konto Ihres aktuellen Browserprofils verbinden,
um anstehende Termine auf der Neuer-Tab-Seite zu sehen. Die Erweiterung fordert
die Berechtigungen `openid` und `email` an, um Ihr Konto zu identifizieren, und
`calendar.events.readonly`, um Ihre Termine zu lesen. Alle Wetterfunktionen sind
auch ohne Kalenderverbindung verfügbar.

<a id="google-user-data-access"></a>

### 3.1 Google-Nutzerdaten, auf die wir zugreifen

Wenn Sie ein Google-Konto verbinden, greifen wir auf Folgendes zu:

- die dauerhafte Kennung und die E-Mail-Adresse Ihres Google-Kontos, um das
  Konto in der Erweiterung zu identifizieren und zu kennzeichnen,
- kurzlebige OAuth-Zugriffstoken, die Chrome bereitstellt, damit die Erweiterung
  Ihre Kontodaten und Kalendertermine direkt bei Google abrufen kann,
- bis zu 50 Termine aus Ihrem primären Google Kalender für heute und die
  nächsten sechs Tage: Titel, Beschreibung, Beginn und Ende, Ganztagsstatus,
  Ort, Terminstatus, Terminart, Ihre Antwort auf die Einladung, Terminkennungen
  und Google-Kalender-Quelllink.

Der Zugriff ist schreibgeschützt. Die Erweiterung kann keine Kalender oder
Termine erstellen, bearbeiten oder löschen.

<a id="google-user-data-use"></a>

### 3.2 Verwendung von Google-Nutzerdaten

Wir verwenden Ihre Kontodaten und Zugriffstoken ausschließlich, um Ihr Konto zu
identifizieren und Ihren Kalender zu lesen. Wir verwenden Termindaten nur, um
anstehende Termine anzuzeigen, zu filtern, zu gruppieren und zu sortieren,
doppelte Einträge zu entfernen und die Originaltermine in Google Kalender zu
verlinken.

Google-Nutzerdaten werden nicht für Werbung, Profilbildung,
Bonitäts-/Berechtigungsentscheidungen oder zum Entwickeln, Verbessern oder
Trainieren allgemeiner KI- oder Machine-Learning-Modelle verwendet.

<a id="google-user-data-sharing"></a>

### 3.3 Weitergabe, Übertragung und Offenlegung

Google-Nutzerdaten werden direkt zwischen Google und der Erweiterung in Ihrem
Browser übertragen und nicht an unsere Server gesendet. Wir verkaufen,
vermieten, teilen, übertragen oder offenbaren sie nicht gegenüber Dritten,
Werbetreibenden, Datenhändlern oder anderen Nutzern. Menschen erhalten keinen
Zugriff auf Ihre Google-Nutzerdaten.

<a id="google-user-data-protection"></a>

### 3.4 Speicherung und Datenschutz

Chrome verwaltet die Anmeldung bei Google, hält Zugriffstoken im Arbeitsspeicher
und erneuert sie bei Bedarf. Die Erweiterung erhält weder Ihr Google-Passwort
noch ein Google-Aktualisierungstoken. Anfragen an Google verwenden HTTPS/TLS.

Die Erweiterung hält Google-Zugriffstoken ausschließlich im Arbeitsspeicher. Sie
speichert die Details Ihrer anstehenden Termine, Ihre Kontokennung, Ihre
E-Mail-Adresse und die gewählte Kategorie im lokalen Speicher der Erweiterung.
Ihr Browserprofil und Ihr Betriebssystem schützen diesen Speicher. Termindetails
werden gespeichert, damit ein neuer Tab sie sofort anzeigen kann, während er
nach Änderungen sucht. Analysen, Diagnoseberichte und Anwendungsprotokolle
enthalten keine Google-Nutzerdaten.

<a id="google-user-data-retention"></a>

### 3.5 Aufbewahrung und Löschung

Jedes Mal, wenn die Erweiterung Ihre Termine lädt, ersetzen sie die zuvor
gespeicherten. Wenn Sie die Verbindung in den Einstellungen der Erweiterung
trennen, werden Kalenderanfragen beendet und die gespeicherten Termine und
Kontodaten gelöscht. Wenn Sie die Erweiterung entfernen, wird auch ihr lokaler
Speicher gelöscht.

Sie können den Zugriff außerdem unter
[Verknüpfungen Ihres Google-Kontos](https://myaccount.google.com/connections)
widerrufen. Dadurch wird die Autorisierung ungültig. Da wir keine
Google-Nutzerdaten auf Servern oder in Server-Backups speichern, gibt es keine
weitere serverseitige Kopie zu löschen.

### 3.6 Google API Services User Data Policy

Die Nutzung und Übertragung von über Google APIs erhaltenen Informationen durch
„Weather Please“ entspricht der
[Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy),
einschließlich der Anforderungen zur eingeschränkten Nutzung.

## 4. Microsoft-Outlook-Daten (optional)

Sie können ein Microsoft-Outlook-Konto verbinden. Die Authentifizierung erfolgt
direkt mit Microsoft über OAuth 2.0; wir sehen oder speichern Ihr Passwort nie.
Die Erweiterung fordert nur Lesezugriff an und kann keine Termine ändern.
Termine werden direkt von Microsoft abgerufen und in Ihrem Browser gespeichert,
damit ein neuer Tab sie sofort anzeigen kann. Sie werden nicht an unsere Server
übertragen oder dort gespeichert. Auch Token werden lokal gespeichert. Beim
Trennen werden Termine und Token gelöscht. Sie können den Zugriff zusätzlich in
den Sicherheitseinstellungen Ihres Microsoft-Kontos widerrufen. Es gilt die
[Microsoft-Datenschutzerklärung](https://privacy.microsoft.com/privacystatement).

## 5. Verwendung anderer Informationen

Ihr Standort wird nur zum Abrufen lokaler Wetterdaten und eines Ortsnamens
verwendet. Wetterdaten, Einstellungen und Standortcache können lokal gespeichert
werden, damit die Erweiterung schnell lädt und Ihre Einstellungen beibehält.

## 6. Ihre Wahlmöglichkeiten

Sie entscheiden, ob Sie Standortzugriff gewähren; ohne ihn funktioniert die
Erweiterung nicht. Kalenderverbindungen sind vollständig optional. Konten können
jederzeit in den Einstellungen getrennt werden.

## 7. Änderungen dieser Datenschutzrichtlinie

Wir können diese Richtlinie aktualisieren. Änderungen werden auf dieser Seite
veröffentlicht und gelten ab ihrer Veröffentlichung.

## 8. Kontakt

Bei Fragen kontaktieren Sie uns unter
[contact@weather-please.app](mailto:contact@weather-please.app).
