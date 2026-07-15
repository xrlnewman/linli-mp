# linli-mp · 邻里平台 微信小程序

> 邻里社区服务平台（社区团购 + 同城跑腿 + 搭子）的 **微信小程序客户端**（居民端 + 团长端），
> 对接后端 [`linli-server`](https://github.com/xrlnewman/linli-server) 的 `api` / `leader` 接口（JWT）。

主打乡镇/农村 + 社区场景，**低识字适配**：大图标、少文字、流程短、关键操作大按钮。

## 项目组成

| 仓库 | 职责 | 协作关系 |
|---|---|---|
| [`linli-mp`](https://github.com/xrlnewman/linli-mp) | 微信小程序（居民端 + 团长端） | 调用 `linli-server` 的小程序与团长 API |
| [`linli-admin`](https://github.com/xrlnewman/linli-admin) | PC 运营管理后台 | 调用 `linli-server` 的后台 API |
| [`linli-server`](https://github.com/xrlnewman/linli-server) | 统一后端 API 与业务数据 | 同时支撑小程序和管理后台 |

---

## 技术栈

| 分类 | 选型 |
|---|---|
| 框架 | **uni-app**（Vue 3 + Vite 模板，一套代码可出微信小程序 / H5） |
| 语言 | Vue 3 `<script setup>` |
| 状态 | Pinia |
| 请求 | `uni.request` 统一封装（JWT 注入 + `{code,message,data}` 信封解析 + 登录态） |
| 样式 | uni 内置组件 + 自定义大图标卡片风格 |

> 开发期可 `pnpm dev:h5` 编译成 H5 在浏览器调试；发布走微信开发者工具。

---

## 功能模块

### 居民端
- **登录**：微信一键登录（小程序 `uni.login` → code → 后端换 JWT；H5/本地开发支持测试 code）
- **首页**：进行中团购、跑腿/搭子/团购四大入口、定位、搜索
- **社区团购**：团购列表 / 详情（团购价+划线价+剩余+自提点）/ 选规格下单（自提/送货）/ **支付（余额 / 微信 / 支付宝可选）** / 我的订单 / 取消 / 确认收货
- **同城跑腿**：发单（帮买/帮送/帮办，试算费用）/ 抢单大厅 / 接单 / 进度流转 / 我发布的·我接的 / 支付 / 互评
- **搭子**：广场 / 类型筛选 / 发起（运动/饭搭/遛娃/拼车/结伴）/ 报名 / 退出 / 留言 / 我发起·我参加
- **钱包**：余额、收支明细（充值/消费/退款/佣金）、**充值（微信/支付宝）**
- **积分**：消费得积分、积分明细
- **个人中心**：资料、我的订单/跑腿/搭子、钱包/积分入口、退出登录

### 团长端
- **工作台**：自提点信息、今日单量、待核销、累计佣金
- **开团**：选品设团购价、发布
- **本点订单 + 核销自提**：扫码/输码核销
- **佣金明细**

---

## 目录结构

```
src/
├─ pages/          各页面（首页/团购/下单/订单/跑腿/搭子/团长/我的/登录）
├─ api/            接口封装（按模块）
├─ utils/          request.js（uni.request 封装）
├─ stores/         pinia（user 登录态）
├─ components/     大图标卡片、商品卡、状态标签等通用组件
├─ static/         图标/占位图
└─ pages.json      页面路由 + tabBar
```

## 快速开始

```bash
pnpm install
# 配后端地址（src/utils 里 BASE_URL，或 .env）
pnpm dev:h5        # 浏览器调试（H5）
pnpm dev:mp-weixin # 输出微信小程序，用微信开发者工具打开 dist/dev/mp-weixin
```

## 演示账号

本地 / H5 开发用测试 code 登录（登录页输入框直接填）：

- `buyer1` —— 居民，有余额、订单、钱包/积分流水
- `leader1` —— 团长，有自提点、本点订单、待核销、佣金
- 其它任意 code —— 生成一个新居民

> 生产环境走微信小程序 `uni.login` 真实登录（需在后台「系统设置」配置小程序 AppID/Secret）。

---

## 生产部署（发布微信小程序）

### 1. 填小程序 AppID

编辑 `src/manifest.json`，把小程序 AppID 填进 `mp-weixin.appid`（在微信公众平台 → 开发管理 → 开发设置 获取）：

```jsonc
// src/manifest.json
"mp-weixin": {
    "appid": "wx你的小程序AppID",
    // ...
}
```

> 同一个 AppID 还要填到后端「系统设置」页（后端 `jscode2session` 换 openid 用），两边一致。

### 2. 配置后端地址并构建

请求基地址取环境变量 `VITE_API_BASE`（见 `src/utils/request.js`，会自动拼 `/api`），默认 `http://127.0.0.1:8001`。
生产在项目根目录建 `.env.production` 指向**线上后端 https 域名**：

```dotenv
# .env.production
VITE_API_BASE=https://api.your-domain.com
```

构建微信小程序：

```bash
pnpm install
pnpm build:mp-weixin       # 产物在 dist/build/mp-weixin
```

### 3. 用微信开发者工具打开 & 配置合法域名

1. 打开**微信开发者工具** → 导入项目 → 目录选 `dist/build/mp-weixin`，AppID 填上面同一个。
2. **配置 request 合法域名**：登录[微信公众平台](https://mp.weixin.qq.com) → 开发管理 → 开发设置 → **服务器域名** → 在 `request 合法域名` 添加后端 **https** 域名（如 `https://api.your-domain.com`）。
   - 小程序正式环境**只允许 https 且必须是已配置的合法域名**；本地调试可在开发者工具勾选「不校验合法域名」临时绕过。

### 4. 体验版 → 提交审核 → 发布

1. 开发者工具点**上传**，填版本号 + 备注 → 上传成功后到微信公众平台 → **版本管理**。
2. 「开发版本」里选刚上传的版本设为**体验版**，扫码内测。
3. 内测通过 → **提交审核** → 微信审核通过后点**发布**，正式上线。

### 5. （可选）发布 H5 版

uni-app 一套代码也可出 H5，部署到任意静态站点：

```bash
pnpm build:h5             # 产物在 dist/build/h5
```

把 `dist/build/h5` 当普通静态站托管（Nginx `root` 指过去即可）；H5 调用后端为跨域，需后端开放对应 CORS 域名。

---

## 功能截图

> 编译 H5 由真实浏览器实测后截取（`docs/screenshots/` 下共 40+ 张，居民端 + 团长端每页每按钮每分支）。登录 code：`buyer1` 居民 / `leader1` 团长。

### 居民端
| 首页 | 团购详情 / 下单 | 我的订单 / 支付 |
|---|---|---|
| ![首页](docs/screenshots/mp-02-home.png) | ![团购详情](docs/screenshots/mp-04-groupbuy-detail.png) | ![订单](docs/screenshots/mp-05-order-list.png) |

| 同城跑腿 | 搭子广场 | 钱包 / 充值 |
|---|---|---|
| ![跑腿](docs/screenshots/mp-06-errand-hall.png) | ![搭子](docs/screenshots/mp-07-companion-plaza.png) | ![钱包](docs/screenshots/mp-09-wallet.png) |

### 团长端
| 团长工作台 | 本点订单 / 核销 | 开团（设团购价） |
|---|---|---|
| ![团长工作台](docs/screenshots/mp-leader-01-dashboard.png) | ![本点订单](docs/screenshots/mp-leader-03-orders.png) | ![开团](docs/screenshots/mp-leader-05b-open-setprice.png) |

---

## 许可证

项目代码以 [MIT License](LICENSE) 开源。第三方依赖遵循其各自许可证；仓库中的品牌标识、产品图片与界面截图仅用于项目展示，不随 MIT 许可证授权。
