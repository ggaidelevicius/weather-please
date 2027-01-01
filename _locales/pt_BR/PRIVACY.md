# Política de Privacidade da extensão de navegador "Weather Please"

_Última atualização: 1º de janeiro de 2027_

Esta política explica quais dados a extensão "Weather Please" acessa, como os
utiliza e protege e quais opções estão disponíveis para você.

## 1. Informações que não coletamos

A extensão não acessa nem coleta seu histórico de navegação, o conteúdo dos
sites que você visita, contatos, arquivos ou identificadores de publicidade. Não
operamos nenhum servidor que receba ou armazene dados da sua Conta do Google ou
do Google Agenda.

## 2. Geolocalização e serviços de terceiros

Para obter informações meteorológicas locais, o "Weather Please" precisa da
localização do seu dispositivo (latitude e longitude). Ao instalar a extensão,
você deverá permitir o acesso à localização. Se você negar o acesso, a extensão
não funcionará.

A localização é enviada diretamente a serviços de terceiros para obter dados
meteorológicos e um nome de local legível. As políticas próprias desses serviços
são aplicáveis:

- [Política do Open-Meteo](https://open-meteo.com/en/terms)
- [Política do Nominatim/OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy)

O Nominatim converte as coordenadas em um nome de local (geocodificação
reversa). O "Weather Please" não armazena nem transmite seus dados de
localização além dessas solicitações.

## 3. Dados de usuário do Google e integração com o Google Agenda (opcional)

No Chrome, você pode conectar a Conta do Google do perfil atual do navegador
para ver os próximos eventos ao abrir uma nova guia. A extensão solicita as
permissões `openid` e `email` para identificar sua conta e
`calendar.events.readonly` para ler seus eventos. Você pode usar todos os
recursos meteorológicos sem conectar um calendário.

<a id="google-user-data-access"></a>

### 3.1 Dados de usuário do Google que acessamos

Se você conectar uma conta, acessaremos:

- o identificador estável e o endereço de e-mail da sua Conta do Google, usados
  para identificar e rotular a conta na extensão,
- tokens de acesso OAuth de curta duração fornecidos pelo Chrome para que a
  extensão solicite os dados da sua conta e os eventos da sua agenda diretamente
  ao Google,
- até 50 eventos do calendário principal para hoje e os próximos seis dias:
  título, descrição, início e término, status de dia inteiro, localização,
  status, tipo e identificadores do evento, sua resposta ao convite e link de
  origem do Google Agenda.

O acesso é somente para leitura. A extensão não pode criar, editar nem excluir
eventos ou calendários.

<a id="google-user-data-use"></a>

### 3.2 Como usamos os dados de usuário do Google

Usamos os dados da sua conta e os tokens de acesso apenas para identificar sua
conta e ler sua agenda. Usamos os dados dos eventos somente para exibir,
filtrar, agrupar e ordenar os próximos eventos, remover duplicatas e fornecer
links para os eventos originais no Google Agenda.

Não usamos dados do Google para publicidade, criação de perfis, decisões de
crédito ou elegibilidade, nem para desenvolver, aprimorar ou treinar modelos
gerais de IA ou aprendizado de máquina.

<a id="google-user-data-sharing"></a>

### 3.3 Compartilhamento, transferência e divulgação

Os dados trafegam diretamente entre o Google e a extensão no seu navegador e não
são enviados aos nossos servidores. Não vendemos, alugamos, compartilhamos,
transferimos nem divulgamos esses dados a terceiros, anunciantes, corretores de
dados ou outros usuários. Não permitimos que pessoas leiam seus dados do Google.

<a id="google-user-data-protection"></a>

### 3.4 Armazenamento e proteção

O Chrome gerencia o login no Google, mantém os tokens de acesso na memória e os
renova quando necessário. A extensão nunca recebe sua senha do Google nem um
token de atualização do Google. As solicitações ao Google usam HTTPS/TLS.

A extensão mantém os tokens de acesso do Google apenas na memória. Ela salva os
detalhes dos seus próximos eventos, o identificador da conta, o endereço de
e-mail e a categoria escolhida no armazenamento local da extensão, protegido
pelo perfil do navegador e pelo sistema operacional. Os detalhes dos eventos são
salvos para que uma nova guia possa mostrá-los imediatamente enquanto verifica
se há alterações. Os dados de usuário do Google não são incluídos em análises,
relatórios de diagnóstico nem registros do aplicativo.

<a id="google-user-data-retention"></a>

### 3.5 Retenção e exclusão

Cada vez que a extensão carrega seus eventos, eles substituem os que ela havia
salvado antes. Ao desconectar a conta nas configurações da extensão, você
interrompe as solicitações ao Google Agenda e exclui os eventos e os dados da
conta salvos. A remoção da extensão também exclui o armazenamento local dela.

Você também pode revogar o acesso em
[Conexões da sua Conta do Google](https://myaccount.google.com/connections), o
que invalida a autorização. Não armazenamos dados do Google em servidores nem em
backups, portanto não há outra cópia no servidor a ser excluída.

### 3.6 Política de Dados do Usuário dos Serviços de API do Google

O uso e a transferência de informações recebidas das APIs do Google pelo
"Weather Please" estão em conformidade com a
[Política de Dados do Usuário dos Serviços de API do Google](https://developers.google.com/terms/api-services-user-data-policy),
incluindo os requisitos de Uso Limitado.

## 4. Dados do Microsoft Outlook (opcional)

Você também pode conectar o Outlook. A autenticação é realizada diretamente com
a Microsoft por meio do OAuth 2.0; nunca vemos nem armazenamos sua senha. A
extensão solicita somente o acesso mínimo de leitura necessário para listar os
próximos eventos e não pode criar, editar nem excluir eventos. Os dados dos
eventos são obtidos diretamente da Microsoft e salvos no seu navegador para que
uma nova guia possa mostrá-los imediatamente. Eles não são transmitidos nem
armazenados nos nossos servidores. Os tokens de acesso também são armazenados
localmente no navegador. Os eventos e os tokens são excluídos quando a conta é
desconectada. Você pode desconectar a conta nas configurações da extensão e
também revogar o acesso nas configurações de segurança da sua conta Microsoft. A
[Declaração de Privacidade da Microsoft](https://privacy.microsoft.com/privacystatement)
é aplicável.

## 5. Como usamos outras informações

A localização é usada somente para obter a previsão do tempo local e um nome de
local. Os dados meteorológicos, as configurações e o cache de localização podem
ser armazenados localmente para acelerar o carregamento e lembrar suas
preferências.

## 6. Suas opções

Você decide se permite o acesso à localização; sem ele, a extensão não funciona.
As conexões de calendário são totalmente opcionais, podem ser desconectadas a
qualquer momento e não são necessárias para usar todos os recursos
meteorológicos. Ao usar o "Weather Please", você reconhece e aceita esses
requisitos.

## 7. Alterações nesta política

Podemos atualizar esta política de tempos em tempos. As alterações serão
publicadas aqui e entrarão em vigor imediatamente após a publicação.

## 8. Contato

Em caso de dúvidas ou sugestões sobre esta política, entre em contato pelo
e-mail [contact@weather-please.app](mailto:contact@weather-please.app).
