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

修改更新站点：`./gradlew assembleDebug -PcontentUrl=https://your-domain.example/course/`，地址须使用 HTTPS 并以 `/` 结尾。默认使用仓库 README 中的线上站点 `https://skyliulu.github.io/LLM-Infra-Explorer/`。

## 内容更新

`npm run build` 除网页外还生成 `version.json`、`release.json` 和 `mobile-content.zip`。现有 Pages 工作流发布整个 dist，因此合并并推送 main 后，新网站与离线内容包一起发布。APK 外壳不必随每次章节修改重装。旧网站尚未发布这些文件时，检查更新会提示暂不可用，本地课程照常阅读。

App 打开/回到前台时最多每15分钟检查一次；“更多 → 检查内容更新”可立即检查。发现新版本后显示下载按钮，下载时继续阅读当前版本。完整下载后验证 ZIP SHA256、每个文件的 SHA256、解包大小与路径，再原子移入独立版本目录；点击“打开新版”才切换。中断、错误校验或磁盘写入失败不会改动正在阅读的版本。保留内置版本、当前版本和一个回退版本；更新待切换时另保留该版本。

新内容须满足 `schema=1`、`minShellVersion <= versionCode`。下载只允许构建配置中站点目录下的 HTTPS 内容，不跟随跨域重定向；WebView 使用独立 HTTPS 本地 origin，不开放 JavaScript 原生接口、文件系统访问或明文网络。ZIP 不能包含 Android 原生可执行文件。外部链接交给系统浏览器。

“更多 → 使用内置版本”随时可恢复；新版本启动未渲染成功而退出时，下次启动会回退。版本切换会重新加载页面；未导出的编辑草稿、正在播放的动画不会跨版本自动保存。

## 阅读体验

原生分层张量图标、深色渐变启动页、真实加载进度和离线提示；保留网页的语言/主题控制。底栏提供返回、资料库、横竖屏切换和更多。大图继续使用原有横向滚动/放大交互。原生界面跟随系统语言，课程语言由网页设置管理。

当前外壳使用 WebView 软件合成，修复 Android 15 / WebView 124 实测的矩形残影与正文遮挡；保留网页原有渐变与图形样式。JavaScript 和 WebAssembly 的执行方式不变。已经检查 Model Loading 的单步、自动播放和旋转，但尚未在实体手机上测量复杂画布的帧率与耗电；后续切回硬件合成时须重新验证实际页面，不能只看构建结果。

## 验证

`node scripts/check-mobile-bundle.mjs` 核对完整离线包、文件哈希和关键运行资源。5 个 JVM 测试覆盖正常解包、篡改、路径穿越、缺入口、额外文件和原生可执行文件；3 个 Android 15 仪器测试读取 APK 内资源、校验本地 HTTPS 响应，并验证启动失败回退与恢复内置版本。Android lint 与 APK 构建检查平台兼容性。

已在 Android 15 ARM64 模拟器的飞行模式下检查首次冷启动、首页、Model Loading 目录/公式、单步与自动播放到服务 Up、横竖屏、返回/资料库、离线版本菜单和恢复内置版本。实体手机、离线 Python 实际执行以及公网内容更新的下载/应用尚未验收。默认线上站点尚未发布更新清单；要等本分支的网页构建修改合并并发布后，才能验证该公网链路。截图与完整边界见 [交付记录](../docs/android/delivery.md)。
