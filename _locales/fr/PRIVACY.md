# Politique de confidentialité de l’extension « Weather Please »

_Dernière mise à jour : 1er janvier 2027_

Cette politique explique les données auxquelles l’extension « Weather Please »
accède, leur utilisation et leur protection, ainsi que vos choix.

## 1. Informations que nous ne collectons pas

L’extension n’accède pas à votre historique de navigation, au contenu des sites
visités, à vos contacts, fichiers ou identifiants publicitaires, et ne les
collecte pas. Nous n’exploitons aucun serveur recevant ou stockant les données
de votre compte Google ou de Google Agenda.

## 2. Géolocalisation et services tiers

Pour fournir la météo locale, « Weather Please » utilise la position de votre
appareil (latitude et longitude). Si vous refusez cet accès, l’extension ne
fonctionnera pas.

La position est envoyée directement à des services tiers pour obtenir la météo
et un nom de lieu lisible. Leurs propres politiques s’appliquent :

- [Politique d’Open-Meteo](https://open-meteo.com/en/terms)
- [Politique de Nominatim/OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy)

Nominatim transforme les coordonnées en nom de lieu (géocodage inverse). «
Weather Please » ne transmet la position que pour ces requêtes.

## 3. Données utilisateur Google et intégration Agenda (facultatif)

Dans Chrome, vous pouvez connecter le compte Google associé à votre profil de
navigateur actuel pour afficher vos prochains événements à chaque nouvel onglet.
L’extension demande les autorisations `openid` et `email` pour identifier votre
compte et `calendar.events.readonly` pour lire vos événements. Toutes les
fonctions météo restent disponibles sans connexion à un agenda.

<a id="google-user-data-access"></a>

### 3.1 Données utilisateur Google auxquelles nous accédons

Si vous connectez un compte, nous accédons :

- à l’identifiant stable et à l’adresse e-mail de votre compte Google, qui
  permettent d’identifier le compte et de l’afficher dans l’extension,
- aux jetons d’accès OAuth de courte durée fournis par Chrome pour que
  l’extension puisse demander directement à Google les informations de votre
  compte et les événements de votre agenda,
- à jusqu’à 50 événements du calendrier principal, pour aujourd’hui et les six
  prochains jours : titre, description, début et fin, journée entière, lieu,
  état, type d’événement, votre réponse à l’invitation, identifiants et lien
  source Google Agenda.

L’accès est en lecture seule. L’extension ne peut ni créer, ni modifier, ni
supprimer des événements ou des agendas.

<a id="google-user-data-use"></a>

### 3.2 Utilisation des données utilisateur Google

Nous utilisons les informations de votre compte et les jetons d’accès uniquement
pour identifier votre compte et consulter votre agenda. Les données des
événements servent uniquement à afficher, filtrer, regrouper et trier les
événements à venir, à éliminer les doublons et à fournir un lien vers les
événements d’origine dans Google Agenda.

Les données Google ne servent pas à la publicité, au profilage, aux décisions de
crédit ou d’éligibilité, ni au développement, à l’amélioration ou à
l’entraînement de modèles généraux d’IA ou d’apprentissage automatique.

<a id="google-user-data-sharing"></a>

### 3.3 Partage, transfert et divulgation

Les données circulent directement entre Google et l’extension dans votre
navigateur et ne sont pas envoyées à nos serveurs. Nous ne les vendons, louons,
partageons, transférons ou divulguons pas à des tiers, annonceurs, courtiers en
données ou autres utilisateurs. Aucun humain n’est autorisé à les lire.

<a id="google-user-data-protection"></a>

### 3.4 Stockage et protection

Chrome gère la connexion à Google, garde les jetons d’accès en mémoire et les
renouvelle si nécessaire. L’extension ne reçoit jamais votre mot de passe Google
ni de jeton d’actualisation Google. Les requêtes adressées à Google utilisent
HTTPS/TLS.

L’extension conserve les jetons d’accès Google uniquement en mémoire. Elle
enregistre les détails de vos prochains événements, l’identifiant de votre
compte, votre adresse e-mail et la catégorie choisie dans le stockage local de
l’extension, protégé par votre profil de navigateur et votre système
d’exploitation. Les détails des événements sont enregistrés afin qu’un nouvel
onglet puisse les afficher immédiatement pendant qu’il recherche d’éventuelles
modifications. Les données utilisateur Google ne figurent ni dans les analyses,
ni dans les rapports de diagnostic, ni dans les journaux de l’application.

<a id="google-user-data-retention"></a>

### 3.5 Conservation et suppression

Chaque fois que l’extension charge vos événements, ceux-ci remplacent ceux
qu’elle avait enregistrés auparavant. La déconnexion dans les paramètres de
l’extension met fin aux requêtes adressées à Google Agenda et supprime les
événements et les informations du compte enregistrés. La désinstallation de
l’extension supprime également son stockage local.

Vous pouvez aussi révoquer l’accès dans les
[connexions de votre compte Google](https://myaccount.google.com/connections),
ce qui invalide l’autorisation. Nous ne conservons aucune copie sur serveur ou
dans des sauvegardes.

### 3.6 Règles Google API Services User Data Policy

L’utilisation et le transfert par « Weather Please » des informations reçues des
API Google respectent la
[Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy),
y compris les exigences d’utilisation limitée.

## 4. Données Microsoft Outlook (facultatif)

Vous pouvez aussi connecter Outlook. L’authentification se fait directement avec
Microsoft via OAuth 2.0 ; nous ne voyons ni ne stockons votre mot de passe.
L’accès est en lecture seule. Les événements sont récupérés directement auprès
de Microsoft et enregistrés dans votre navigateur afin qu’un nouvel onglet
puisse les afficher immédiatement. Ils ne sont ni transmis à nos serveurs ni
stockés sur ceux-ci. Les jetons sont également stockés localement. Les
événements et les jetons sont supprimés à la déconnexion. Vous pouvez aussi
révoquer l’accès chez Microsoft. La
[Déclaration de confidentialité Microsoft](https://privacy.microsoft.com/privacystatement)
s’applique.

## 5. Utilisation des autres informations

La position sert uniquement à obtenir la météo locale et un nom de lieu. La
météo, les réglages et le cache de position peuvent être stockés localement pour
accélérer le chargement et mémoriser vos préférences.

## 6. Vos choix

Vous choisissez d’autoriser ou non la position ; sans elle, l’extension ne
fonctionne pas. Les connexions aux agendas sont entièrement facultatives et
peuvent être supprimées à tout moment.

## 7. Modifications de cette politique

Nous pouvons mettre cette politique à jour. Les modifications sont publiées ici
et prennent effet dès leur publication.

## 8. Contact

Pour toute question, écrivez à
[contact@weather-please.app](mailto:contact@weather-please.app).
