# Privacy Policy for the "Weather Please" Browser Extension

_Last updated: January 1, 2027_

This policy explains what data the "Weather Please" browser extension accesses,
how it uses and protects that data, and the choices available to you.

## 1. Information We Don't Collect

The extension does not access or collect your browsing history, the contents of
websites you visit, contacts, files, or advertising identifiers. We do not
operate a server that receives or stores your Google account or Google Calendar
data.

## 2. Geolocation Data and Third-Party Services

To retrieve local weather information, "Weather Please" requires access to your
device's geolocation (latitude and longitude). Upon installation, you will be
prompted to allow location access. If you decline, the extension will not
function.

Location data is sent directly to third-party services to fetch weather updates
and to display a user-friendly location name. These services operate under their
own privacy policies, which you can review here:

- [Open-Meteo Privacy Policy](https://open-meteo.com/en/terms)
- [Nominatim (OpenStreetMap) Privacy Policy](https://osmfoundation.org/wiki/Privacy_Policy)

Nominatim is used to convert your coordinates into a readable location name
(reverse geocoding). "Weather Please" does not store or transmit your location
data beyond these requests.

## 3. Google User Data and Calendar Integration (Optional)

In Chrome, you can connect the Google account for your current browser profile
to see upcoming events on your new tab page. The extension requests `openid` and
`email` to identify your account and `calendar.events.readonly` to read your
events. You can use all weather features without connecting a calendar.

### 3.1 Google User Data We Access

If you connect a Google account, we access:

- Your Google account's stable identifier and email address, used to identify
  and label your account in the extension.
- Short-lived OAuth access tokens that Chrome provides so the extension can
  request your account details and calendar events directly from Google.
- Up to 50 events from your primary Google Calendar, covering today and the next
  six days. The event fields accessed are title, description, start and end
  time, all-day status, location, event status, event type, your response to the
  invitation, event identifiers, and the Google Calendar source link.

This is read-only access. The extension cannot create, edit, delete, or
otherwise modify your events or calendars.

### 3.2 How We Use Google User Data

We use your account information and access tokens only to identify your account
and read your calendar. We use event data only to display, filter, group, sort,
and deduplicate upcoming events and to link to the original events in Google
Calendar.

Google user data is not used for advertising, profiling, credit or eligibility
decisions, or developing, improving, or training general-purpose artificial
intelligence or machine-learning models.

### 3.3 Sharing, Transfer, and Disclosure of Google User Data

Google user data travels directly between Google and the extension in your
browser. It is not transmitted to our servers. We do not sell, rent, share,
transfer, or disclose Google user data to third parties, advertisers, data
brokers, or other users. We do not permit humans to read your Google user data.

### 3.4 Storage and Data Protection

Chrome handles Google sign-in, caches access tokens in memory, and renews them
as needed. The extension never receives your Google password or a Google refresh
token. Requests to Google use HTTPS/TLS.

The extension keeps Google access tokens in memory only. It saves your upcoming
event details, account identifier, email address, and chosen category in local
extension storage, protected by your browser profile and operating system. Event
details are saved so that a new tab can show them immediately while it checks
for changes. No Google user data is included in analytics, diagnostic reports,
or application logs.

### 3.5 Retention and Deletion of Google User Data

Each time the extension loads your events, they replace the ones it saved
before. Disconnecting in the extension settings stops calendar requests and
deletes the saved events and account information. Removing the extension also
removes its local storage.

You may also revoke access from your
[Google Account connections](https://myaccount.google.com/connections), which
invalidates the authorization. Because we do not keep Google user data on our
servers or in server backups, there is no additional server-side copy to request
that we delete.

### 3.6 Google API Services User Data Policy

"Weather Please's" use and transfer of information received from Google APIs
adheres to the
[Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy),
including the Limited Use requirements.

## 4. Microsoft Outlook Data (Optional)

You may also connect a Microsoft Outlook account to display upcoming events. For
this integration:

- Authentication happens directly between your browser and Microsoft using OAuth
  2.0. We never see or store your password.
- The extension requests the minimum read-only access required to list your
  upcoming events. It cannot create, edit, or delete events.
- Event data is fetched directly from Microsoft and saved in your browser so
  that a new tab can show it immediately. It is not transmitted to or stored on
  our servers, and is deleted when you disconnect the account.
- Sign-in tokens are stored locally in your browser and are deleted when you
  disconnect the account.
- You can disconnect the account in the extension's settings and revoke access
  from your Microsoft account security settings.

Microsoft's handling of your data is governed by the
[Microsoft Privacy Statement](https://privacy.microsoft.com/privacystatement).

## 5. How We Use Other Information

Your geolocation is used only to retrieve local weather data and a readable
place name from the services described above. Weather data, your selected
settings, and location cache may be stored locally in your browser so the
extension can load quickly and remember your preferences.

## 6. Your Choices

You may choose whether to grant location access when prompted. If you do not
allow it, the extension will not function. Calendar connections are entirely
optional, and the extension works fully without them. By using "Weather Please,"
you acknowledge and accept these requirements.

## 7. Changes to This Privacy Policy

We may update this Privacy Policy from time to time. Changes will be posted on
this page and take effect immediately upon posting.

## 8. Contact Us

If you have any questions or suggestions about this Privacy Policy, contact us
at [contact@weather-please.app](mailto:contact@weather-please.app).
