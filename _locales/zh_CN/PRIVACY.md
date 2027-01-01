# “Weather Please”浏览器扩展隐私政策

_最后更新日期：2027 年 1 月 1 日_

本政策说明扩展程序访问哪些数据、如何使用和保护这些数据，以及您可作出的选择。

## 1. 我们不收集的信息

扩展程序不会访问或收集您的浏览历史、所访问网站的内容、联系人、文件或广告标识符。我们不运营任何接收或存储您的
Google 账户或 Google 日历数据的服务器。

## 2. 地理位置与第三方服务

为获取本地天气，“Weather
Please”会使用设备的经纬度。若拒绝授权，扩展程序将无法运行。位置数据仅为获取天气和易读地名而直接发送至以下服务，并适用其隐私政策：

- [Open-Meteo](https://open-meteo.com/en/terms)
- [Nominatim/OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy)

Nominatim 用于将坐标转换为地名（反向地理编码）。位置数据只会为这些请求而传输。

## 3. Google 用户数据与日历集成（可选）

在 Chrome 中，您可以连接当前浏览器个人资料所用的 Google
账户，在新标签页查看近期事件。扩展程序申请 `openid` 和 `email`
权限来识别您的账户，并申请 `calendar.events.readonly`
权限来读取日历事件。即使不连接日历，也可以使用全部天气功能。

<a id="google-user-data-access"></a>

### 3.1 我们访问的 Google 用户数据

- 您的 Google 账户的固定标识符和电子邮件地址，用于在扩展程序中识别和标注您的账户
- Chrome 提供的短期 OAuth 访问令牌，供扩展程序直接向 Google
  请求您的账户信息和日历事件
- 主日历中今天及未来六天内最多 50
  个事件：标题、说明、开始和结束时间、全天状态、地点、事件状态、事件类型、您对邀请的回复、事件标识符及
  Google 日历来源链接。

访问权限为只读。扩展程序无法创建、编辑或删除事件或日历。

<a id="google-user-data-use"></a>

### 3.2 Google 用户数据的用途

我们仅使用账户信息和访问令牌来识别您的账户和读取您的日历。事件数据仅用于显示近期事件、对其进行筛选、分组和排序、移除重复项，以及提供指向
Google 日历中原始事件的链接。

Google
用户数据不会用于广告、用户画像、信用或资格决定，也不会用于开发、改进或训练通用
AI 或机器学习模型。

<a id="google-user-data-sharing"></a>

### 3.3 共享、传输与披露

数据仅在 Google
与您浏览器中的扩展程序之间直接传输，不会发送到我们的服务器。我们不会向第三方、广告商、数据经纪商或其他用户出售、出租、共享、转移或披露这些数据，也不允许人工读取。

<a id="google-user-data-protection"></a>

### 3.4 存储与保护

Chrome 负责处理 Google
登录，将访问令牌缓存在内存中，并根据需要续期。扩展程序不会收到您的 Google 密码或
Google 刷新令牌。向 Google 发送的请求使用 HTTPS/TLS。

扩展程序仅在内存中保留 Google
访问令牌。您即将到来的事件详情、账户标识符、电子邮件地址和所选类别保存在扩展程序的本地存储空间中，受浏览器个人资料和操作系统的保护。保存事件详情是为了让新标签页在检查更改的同时立即显示这些事件。分析数据、诊断报告和应用日志均不包含
Google 用户数据。

<a id="google-user-data-retention"></a>

### 3.5 保留与删除

扩展程序每次加载您的事件时，都会替换之前保存的事件。在扩展程序设置中断开连接后，扩展程序会停止发送日历请求，并删除已保存的事件和账户信息。卸载扩展程序也会清除其本地存储空间。

您还可在
[Google 账户关联](https://myaccount.google.com/connections)中撤销访问，使授权失效。我们不在服务器或服务器备份中保存
Google 数据，因此不存在其他服务器副本需要删除。

### 3.6 Google API 服务用户数据政策

“Weather Please”对 Google API 信息的使用和传输遵守
[Google API 服务用户数据政策](https://developers.google.com/terms/api-services-user-data-policy)，包括有限使用要求。

## 4. Microsoft Outlook 数据（可选）

您也可连接 Outlook。身份验证通过 OAuth 2.0 直接与 Microsoft
进行；我们不会接收或保存密码。权限为只读。事件直接从 Microsoft
获取，并保存在您的浏览器中，以便新标签页立即显示。事件不会传输到我们的服务器，也不会存储在我们的服务器上。令牌同样保存在本地。断开连接时会删除事件和令牌。您也可在
Microsoft 撤销访问。适用
[Microsoft 隐私声明](https://privacy.microsoft.com/privacystatement)。

## 5. 其他信息的使用

位置仅用于获取本地天气和地名。为加快加载并记住偏好，天气数据、设置及位置缓存可能保存在本地。

## 6. 您的选择

您可拒绝位置权限，但扩展程序将无法运行。日历连接完全可选，且可随时断开。

## 7. 政策变更

我们可能更新本政策。变更在本页面发布时生效。

## 8. 联系我们

请联系 [contact@weather-please.app](mailto:contact@weather-please.app)。
