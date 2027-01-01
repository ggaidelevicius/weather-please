# Política de privacidad de la extensión de navegador "Weather Please"

_Última actualización: 1 de enero de 2027_

Esta política explica a qué datos accede la extensión "Weather Please", cómo los
utiliza y protege, y las opciones disponibles para ti.

## 1. Información que no recopilamos

La extensión no accede ni recopila tu historial de navegación, el contenido de
los sitios que visitas, contactos, archivos ni identificadores publicitarios. No
operamos ningún servidor que reciba o almacene datos de tu cuenta de Google o de
Google Calendar.

## 2. Geolocalización y servicios de terceros

Para obtener información meteorológica local, "Weather Please" necesita la
ubicación de tu dispositivo (latitud y longitud). Si rechazas el acceso, la
extensión no funcionará.

La ubicación se envía directamente a servicios de terceros para obtener datos
meteorológicos y un nombre de lugar legible. Se aplican sus propias políticas:

- [Política de Open-Meteo](https://open-meteo.com/en/terms)
- [Política de Nominatim/OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy)

Nominatim convierte las coordenadas en un nombre de lugar (geocodificación
inversa). "Weather Please" solo transmite la ubicación para estas solicitudes.

## 3. Datos de usuario de Google e integración con Calendar (opcional)

En Chrome, puedes conectar la cuenta de Google de tu perfil de navegador actual
para ver los próximos eventos al abrir una pestaña nueva. La extensión solicita
los permisos `openid` y `email` para identificar tu cuenta y
`calendar.events.readonly` para leer tus eventos. Puedes usar todas las
funciones meteorológicas sin conectar un calendario.

<a id="google-user-data-access"></a>

### 3.1 Datos de usuario de Google a los que accedemos

Si conectas una cuenta, accedemos a:

- el identificador estable y la dirección de correo electrónico de tu cuenta de
  Google, que permiten identificar y etiquetar la cuenta en la extensión,
- tokens de acceso OAuth de corta duración que Chrome proporciona para que la
  extensión solicite los datos de tu cuenta y los eventos de tu calendario
  directamente a Google,
- hasta 50 eventos del calendario principal para hoy y los próximos seis días:
  título, descripción, inicio y fin, estado de día completo, ubicación, estado,
  tipo e identificadores del evento, tu respuesta a la invitación y enlace de
  origen de Google Calendar.

El acceso es de solo lectura. La extensión no puede crear, editar ni eliminar
eventos o calendarios.

<a id="google-user-data-use"></a>

### 3.2 Cómo usamos los datos de usuario de Google

Usamos los datos de tu cuenta y los tokens de acceso únicamente para identificar
tu cuenta y leer tu calendario. Solo usamos los datos de los eventos para
mostrar, filtrar, agrupar y ordenar los próximos eventos, eliminar duplicados y
ofrecer enlaces a los eventos originales en Google Calendar.

No usamos datos de Google para publicidad, elaboración de perfiles, decisiones
crediticias o de elegibilidad, ni para desarrollar, mejorar o entrenar modelos
generales de IA o aprendizaje automático.

<a id="google-user-data-sharing"></a>

### 3.3 Uso compartido, transferencia y divulgación

Los datos viajan directamente entre Google y la extensión en tu navegador y no
se envían a nuestros servidores. No los vendemos, alquilamos, compartimos,
transferimos ni divulgamos a terceros, anunciantes, corredores de datos u otros
usuarios. No permitimos que personas lean tus datos de Google.

<a id="google-user-data-protection"></a>

### 3.4 Almacenamiento y protección

Chrome gestiona el inicio de sesión en Google, guarda los tokens de acceso en
memoria y los renueva cuando es necesario. La extensión nunca recibe tu
contraseña de Google ni un token de actualización de Google. Las solicitudes a
Google usan HTTPS/TLS.

La extensión conserva los tokens de acceso de Google solo en memoria. Guarda los
detalles de tus próximos eventos, el identificador de tu cuenta, tu dirección de
correo electrónico y la categoría elegida en el almacenamiento local de la
extensión, protegido por el perfil del navegador y el sistema operativo. Los
detalles de los eventos se guardan para que una pestaña nueva pueda mostrarlos
de inmediato mientras comprueba si hay cambios. Los datos de usuario de Google
no se incluyen en análisis, informes de diagnóstico ni registros de la
aplicación.

<a id="google-user-data-retention"></a>

### 3.5 Conservación y eliminación

Cada vez que la extensión carga tus eventos, estos sustituyen a los que había
guardado antes. Al desconectar la cuenta en la configuración de la extensión, se
detienen las solicitudes al calendario y se eliminan los eventos y los datos de
la cuenta guardados. Al desinstalar la extensión, también se elimina su
almacenamiento local.

También puedes revocar el acceso en
[Conexiones de tu cuenta de Google](https://myaccount.google.com/connections),
lo que invalida la autorización. No guardamos datos de Google en servidores ni
copias de seguridad, por lo que no existe otra copia del servidor que eliminar.

### 3.6 Política de datos de usuario de los servicios de API de Google

El uso y la transferencia de información de las APIs de Google por "Weather
Please" cumplen la
[Política de datos de usuario de los servicios de API de Google](https://developers.google.com/terms/api-services-user-data-policy),
incluidos los requisitos de Uso limitado.

## 4. Datos de Microsoft Outlook (opcional)

También puedes conectar Outlook. La autenticación se realiza directamente con
Microsoft mediante OAuth 2.0; nunca vemos ni guardamos tu contraseña. La
extensión solicita solo lectura y no puede modificar eventos. Los eventos se
obtienen directamente de Microsoft y se guardan en tu navegador para que una
pestaña nueva pueda mostrarlos de inmediato. No se transmiten a nuestros
servidores ni se almacenan en ellos. Los tokens también se guardan localmente.
Al desconectar, se eliminan los eventos y los tokens. También puedes revocar el
acceso en Microsoft. Se aplica la
[Declaración de privacidad de Microsoft](https://privacy.microsoft.com/privacystatement).

## 5. Cómo usamos otra información

La ubicación solo se usa para obtener el tiempo local y un nombre de lugar. Los
datos meteorológicos, ajustes y caché de ubicación pueden guardarse localmente
para cargar más rápido y recordar tus preferencias.

## 6. Tus opciones

Tú decides si permites la ubicación; sin ella, la extensión no funciona. Las
conexiones de calendario son totalmente opcionales y pueden desconectarse en
cualquier momento.

## 7. Cambios en esta política

Podemos actualizar esta política. Los cambios se publicarán aquí y entrarán en
vigor al publicarse.

## 8. Contacto

Para cualquier consulta, escribe a
[contact@weather-please.app](mailto:contact@weather-please.app).
