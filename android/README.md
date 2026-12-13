# LLM Infra Explorer · Android

Android 8.0+ 的离线阅读 App。现有 React 手机页面运行在 WebView 中；APK 内置构建时的全部课程、图解、KaTeX 字体和 Pyodide/NumPy 运行文件，首次启动也不要求联网。外部源码、网站链接和 GitHub 星标需要网络。原项目运行文件的许可证随离线包保留。

## 构建

需要 Node.js 20+、JDK 17、Android SDK Platform 35 与 Build Tools 35.0.0。

```bash
npm ci
npm run android:prepare
cd android
./gradlew testDebugUnitTest lintDebug assembleDebug
```

如已启动 Android 模拟器或连接设备，可在 `android/` 中执行 `./gradlew connectedDebugAndroidTest`，验证实际 APK 内资源、本地 HTTPS 加载和版本回退。

安装包位于 `app/build/outputs/apk/debug/app-debug.apk`。这是开发签名的体验包；同一签名可以覆盖安装，正式分发须使用固定且妥善备份的发布签名。GitHub Actions 的 Build Android APK 工作流生成体验包 artifact；CI 新环境的默认 debug 签名可能不同，不能当作稳定的正式更新渠道。

## 正式 APK 与固定下载入口

管理员首次接手时，可直接按 [Android 发版操作单](../docs/android/release-operator.md) 操作。

[下载最新正式 APK](https://github.com/skyliulu/LLM-Infra-Explorer/releases/latest/download/LLM-Infra-Explorer.apk)。首次成功发布后入口生效；每个正式 Release 都包含同名 APK、`SHA256SUMS` 和 `LLM-Infra-Explorer-release.json`。Release 不受 Actions artifact 的 30 天保留期限制。

`Publish Android Release` 在推送 `android-v1.0.0` 这样的正式版本标签时运行；也可从 main 手动运行，填写已经存在的标签。标签必须能从 main 追溯，且与 `android/version.json` 中的 `versionName` 完全一致。新正式版的 `versionCode` 必须高于上一版，签名必须匹配 `android/signing-certificate.sha256` 和上一版证书。

### 一次性签名设置

仓库 `Settings → Secrets and variables → Actions → New repository secret` 需要以下四项。密钥与密码只保存到仓库 Secrets 和本机私有备份，不写入 Git、PR 或聊天正文。

| Secret | 内容 |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | 正式 keystore 文件的完整 Base64 编码，非文件路径 |
| `ANDROID_KEYSTORE_PASSWORD` | keystore 密码 |
| `ANDROID_KEY_ALIAS` | keystore 中的签名 alias |
| `ANDROID_KEY_PASSWORD` | alias 对应的私钥密码 |

本次专用正式签名已在本机生成，公共证书指纹写入 `android/signing-certificate.sha256`；私钥与恢复配置保存在用户配置目录 `~/.config/llm-infra-explorer/android-signing/`，文件权限仅限当前用户。该目录不在仓库中，需另行妥善备份；工作流不会每次生成新的正式密钥。不要用临时 CI 测试签名替代它。

### 发布一个版本

1. 在 `android/version.json` 设置 `versionName` 和递增的 `versionCode`，通过 PR 合并到 main。首个版本为 `1.0.0` / `1`。
2. 确认上述四个 Secrets 已配置。在要发布的 main 提交上创建并推送标签：

```bash
git switch main
git pull --ff-only
git tag android-v1.0.0
git push origin android-v1.0.0
```

3. Actions 构建课程 → 恢复签名 → 测试与 `assembleRelease` → 校验 APK 包名/版本/正式证书 → 生成 APK、校验值与公开元数据 → 上传草稿 Release → 全部成功后发布并标记 Latest。只有发布任务具有 `contents: write`；PR 检查不读取正式签名，只使用临时 QA 密钥验证 Release 打包。
4. 下载页和固定 APK 地址自动指向该版本。原生 APK 仍由 Android 安装界面确认安装；课程包更新继续使用 App 内下载和切换流程。

首次正式安装需要卸载之前 debug 签名的体验包；卸载会移除其本机课程缓存。正式版之间保持应用包名、签名一致，即可覆盖升级。

### 失败与重试

缺 Secrets、密码错误、签名不匹配、标签/版本不一致会失败，流程不会改用 debug 签名。发布前会验证上一正式版的版本号与证书。上传失败时草稿保留，修复后可在 main 手动重跑同一标签；只允许复用相同提交的未发布草稿。已经发布的标签及 APK 不覆盖，需提升版本并创建新标签；失败的新版不改变原 Latest 下载地址。

本地正式构建需把四个签名环境变量 `ANDROID_KEYSTORE_PATH`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD` 设为对应私有值，然后运行：

```bash
npm run android:prepare
npm run check:android-release
android/gradlew -p android testDebugUnitTest lintRelease assembleRelease
node scripts/android-release.mjs bundle
```

输出位于 `android/app/build/release-bundle/`。`bundle` 会实际验证 APK 签名与公共证书指纹、包名和版本，输出文件中不含私钥或签名密码。

修改更新站点：`./gradlew assembleDebug -PcontentUrl=https://your-domain.example/course/`，地址须使用 HTTPS 并以 `/` 结尾。默认使用仓库 README 中的线上站点 `https://skyliulu.github.io/LLM-Infra-Explorer/`。

## 内容更新

`npm run build` 除网页外还生成 `version.json`、`release.json` 和 `mobile-content.zip`。现有 Pages 工作流发布整个 dist，因此合并并推送 main 后，新网站与离线内容包一起发布。APK 外壳不必随每次章节修改重装。旧网站尚未发布这些文件时，检查更新会提示暂不可用，本地课程照常阅读。

App 打开/回到前台时最多每15分钟检查一次；“更多 → 检查内容更新”可立即检查。发现新版本后显示下载按钮，下载时继续阅读当前版本。完整下载后验证 ZIP SHA256、每个文件的 SHA256、解包大小与路径，再原子移入独立版本目录；点击“打开新版”才切换。中断、错误校验或磁盘写入失败不会改动正在阅读的版本。保留内置版本、当前版本和一个回退版本；更新待切换时另保留该版本。

新内容须满足 `schema=1`、`minShellVersion <= versionCode`。下载只允许构建配置中站点目录下的 HTTPS 内容，不跟随跨域重定向；WebView 使用独立 HTTPS 本地 origin，不开放 JavaScript 原生接口、文件系统访问或明文网络。ZIP 不能包含 Android 原生可执行文件。外部链接交给系统浏览器。

“更多 → 使用内置版本”随时可恢复；新版本启动未渲染成功而退出时，下次启动会回退。版本切换会重新加载页面；未导出的编辑草稿、正在播放的动画不会跨版本自动保存。

## 阅读体验

原生分层张量图标、深色渐变启动页、真实加载进度和离线提示；保留网页的语言/主题控制。底栏提供返回、资料库、横竖屏切换和更多。手机上的模型加载、Block、MoE 路由、前缀树和通信拓扑使用纵向或紧凑布局；其他已适配 SVG 默认展示全图，按需放大查看细节。桌面保留原布局。原生界面跟随系统语言，课程语言由网页设置管理。

1.0.1 外壳默认使用 WebView 硬件加速，取消 1.0.0 全局强制软件绘制和离屏预栅格化。若设备出现正文遮挡或残影，可在“更多 → 使用兼容显示（较慢）”切回软件绘制；再点“使用流畅显示”即可恢复，选择会保存在本机。

这项原生修复需要覆盖安装新 APK，课程更新不能改变旧外壳的绘制方式。预览包升级时，已经下载并启用的旧课程会保留；要查看预览包内的新布局，可断网后选择“更多 → 使用内置版本”。正式网页发布后也可按内容更新流程下载并打开新课程。三星实体机的帧率尚未测量，验收范围见 [手机体验修复记录](../docs/android/mobile-qa.md)。

## 验证

`node scripts/check-mobile-bundle.mjs` 核对完整离线包、文件哈希和关键运行资源。5 个 JVM 测试覆盖正常解包、篡改、路径穿越、缺入口、额外文件和原生可执行文件；3 个 Android 15 仪器测试读取 APK 内资源、校验本地 HTTPS 响应，并验证启动失败回退与恢复内置版本。Android lint 与 APK 构建检查平台兼容性。

已在 Android 15 ARM64 模拟器的飞行模式下检查首次冷启动、首页、Model Loading 目录/公式、单步与自动播放到服务 Up、横竖屏、返回/资料库、离线版本菜单和恢复内置版本。2026-12-09 在 #25 合并发布后，额外验证了真实旧版 28 章课程 → 公网发现新版 → 下载/校验 → 手动切换为 29 章 → 再次断网阅读；公网课程包全部 173 个文件哈希通过。实体手机、离线 Python 实际执行尚未验收。首次原生离线验收与边界见 [交付记录](../docs/android/delivery.md)。
