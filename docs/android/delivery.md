# Android 离线体验包交付记录

实际运行验收：2026-12-08；PR 整理：2026-12-09。分支：`codex/android-offline-app`。

Model Loading 已通过 [PR #24](https://github.com/skyliulu/LLM-Infra-Explorer/pull/24) 合并。本 PR 在最新 main 上单独提交 Android 外壳、离线打包及验收记录，包含六张实际 Android 截图，尚未部署到公网。

## 安装包

- 体验包：`LLM-Infra-Explorer-1.0.0-offline.apk`；可按 [构建说明](../../android/README.md) 重建，CI 构建产物以 Actions artifact 提供，不将 APK 或签名密钥提交到 Git。
- Android 8.0+；开发签名；应用版本 1.0.0；包名 `io.llminfra.explorer`。
- 21,250,234 字节，约 20.3 MiB。
- SHA256：`75d14f1e8f1b947903664afd8019b5060cef86786b38ffce3d140c8a80912be7`。
- `apksigner verify --verbose` 通过，APK v2 签名有效。
- 内置内容 ID：`417b5311d0a8af7b5e5c`；网页来源提交：`8391b1322299`，包括 29 章。
- 内容 ZIP：173 个文件，13,303,837 字节；SHA256 `3ac0a93e361cebe5c08a61f3056b687c86e3b4764eef29036b9ad3e766f92f36`。APK 同时包含版本清单。

## 实际验收

测试环境：Android 15 / API 35、ARM64 Google APIs 模拟器，1080×2400，WebView 124.0.6367.219。使用原生 UI 操作并检查实际截图。模拟器开启飞行模式、关闭 Wi-Fi；未改动用户电脑的网络设置。

| 检查 | 结果与边界 |
| --- | --- |
| 第一次安装后的断网冷启动 | 通过；此前没有网站缓存，直接显示内置首页、章节入口、预览图及字体。 |
| 中文 / 英文 | 通过；共享网页语言控制正常。原生菜单随 Android 系统语言，本次系统为英文。 |
| Light / Dark | 通过；实际检查 Model Loading 正文、树形目录、形状公式和菜单；首页保持品牌深色外观。 |
| Model Loading 章节 | 离线打开、目录跳转、单步从 0/11 到 1/11、自动播放至 11/11“服务 Up”均通过。 |
| 横屏 / 竖屏 | 可切换，底栏标签跟随实际方向，保留当前章节和播放状态。宽图沿用网页横向滚动。 |
| 返回 / 资料库 | 原生 Library 返回首页；Back 回到 Model Loading，页面正常渲染。 |
| 离线版本菜单 | 显示内置内容 ID 与 App 版本；可恢复内置版本并重新进入首页。 |
| 断网检查更新 | 阅读界面保持可用；未显示下载就绪状态。 |
| 内容完整性检查 | 173 个 ZIP 文件及每文件 SHA256 通过；KaTeX 字体、章节块、Pyodide/NumPy 资源在包内。 |
| JVM 测试 | 5/5，通过；正常解包、篡改、路径穿越、缺入口、额外文件和原生代码载荷。 |
| Android 仪器测试 | 3/3，通过；实际 APK 资源哈希、本地 HTTPS MIME/路径边界、失败启动回退/健康版本保留/恢复内置版本。 |
| 共享与导航 | `npm run check:workbench` 通过，29 章关系及分享校验正常。 |
| 构建与 lint | 网页生产构建、`android:prepare`、`assembleDebug`、`testDebugUnitTest`、`lintDebug` 通过；lint 0 error、15 warning。 |

原生底栏、离线包与更新机制没有修改已有课程的教学模型或页面源码。以上是代表性原生阅读路径，不代表重新验收了全部 29 章的所有分支。

## 渲染修复与取舍

最初 Android WebView 的硬件合成出现矩形残影和正文遮挡。切换模拟器 GPU 后端、等待 visual-state callback、预栅格化以及简化渐变均未消除；同一页面在浏览器显示正常。最终保留原始网页样式，使用 `View.LAYER_TYPE_SOFTWARE` 修复 WebView 合成。实际复查首页、中英文、深浅色 Model Loading、单步和连续播放后，文字与图形不再被遮挡。

JavaScript / WebAssembly 执行不变。尚未测量实体手机上复杂画布的帧率、内存及耗电；不能据此宣称与硬件合成性能相同。修复前截图与浏览器对照图保留本地，PR 仅包含最终 Android 页面和飞行模式证据。

## 更新行为与尚未覆盖的部分

后续网页构建会输出 `version.json` 和 `mobile-content.zip`；App 检查版本、显示下载入口，完整下载后验证归档与所有文件，再等待用户点击打开新版。启动失败时保留回退途径。APK 内置版本始终可恢复。

默认源为 `https://skyliulu.github.io/LLM-Infra-Explorer/`。本地 Android 分支尚未合并或发布，因此默认站点还没有这套更新清单；本次没有验证公网下载→应用新版本的完整链路，也没有声称已启用线上更新。解包、校验、激活、回退分别有本地与 Android 测试。正式发布需固定发布签名；CI 的临时 debug 签名不能作为稳定 APK 升级渠道。

未覆盖：实体 Android 手机、其他 WebView 版本、离线 Python 实际执行、全部章节的复杂动画性能、外部链接在联网时的系统浏览器跳转。源码及外部网站链接需要网络。

## 最终截图

![离线首页中文](../images/android/offline-home.jpg)

![离线 Model Loading 与公式](../images/android/model-loading-light.jpg)

![离线启动播放完成](../images/android/startup-offline.jpg)

![深色英文页面](../images/android/model-loading-dark-en.jpg)

![离线版本菜单](../images/android/offline-library.jpg)

![飞行模式及 Wi-Fi 关闭](../images/android/airplane-mode.jpg)

横屏原生截图保留本地；模拟器宿主窗口未随设备旋转，因此该截图中内容方向与竖屏窗口垂直，未选入 PR。

## 实现依据

采用 Android 官方 [WebViewAssetLoader 本地 HTTPS 加载](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content)，不开放 JavaScript 原生接口。页面渲染确认使用 [postVisualStateCallback](https://developer.android.com/reference/android/webkit/WebView#postVisualStateCallback(long,%20android.webkit.WebView.VisualStateCallback))。原生启动体验参考 [Splash screens](https://developer.android.com/develop/ui/views/launch/splash-screen)。
