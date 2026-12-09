# Android Release 发布验收

2026-12-09（北京时间）。开发分支 `codex/android-release-validation` 基于 #25 合并提交 `1f4f1b4c8a0d67d7050d765fdadeb763ed44e14e`，重新提交 Android CI 修复与正式发布配置供审核。

## 本次审核状态

- 上游 main 已恢复到 #25 合并后的提交；本分支运行时代码及发布配置与已验证的 `968b6148fe545a2b2af3b868ed75d33fd830c05e` 一致。后续补充仅为本验收记录、操作说明、截图和中英文 README 下载入口。
- 已有 `android-v1.0.0` 正式 Release、同名标签及四项签名 Secrets 按维护人要求保留。提交本分支供审核不会重新发布 APK；本次不合并 PR、不创建或移动标签。
- 已发布 APK 与本地开发分支 APK 分别记录下面的校验值，二者使用同一正式证书和同一课程内容。APK 文件本身不提交到 Git。

## 已验证

- `npm run check:android-release`：正式版本与标签一致；拒绝无效版本、非正式版本、换行和命令文本；拒绝不递增的 versionCode、变更证书、覆盖已发布版本及复用其他提交的草稿。
- `npm run android:prepare`、离线内容 173 个文件哈希检查通过。
- 使用本机专用正式密钥执行 `testDebugUnitTest lintRelease assembleRelease` 通过，JVM 5/5。
- `bundle` 实际调用 Android `apksigner` 和 `aapt`，核对签名、包名、版本及非 debuggable 构建，成功生成固定名称 APK、SHA256SUMS 和公开版本元数据。
- 正式公共证书 SHA256：`27032a995db415dd7742ca9678b4c19823278e7524466fbf09eadad5ef115db2`。私钥与密码未进入 Git；本机文件使用仅当前用户可读权限。
- 缺少签名环境变量时，`assembleRelease` 明确失败；提供错误的预期证书时，`bundle` 明确失败。
- 官方 actionlint 1.7.12 检查 Android CI 和正式发布 workflow 通过。
- PR CI 使用一次性 QA 密钥验证 Release 打包，不读取正式密钥。正式 publish 命令另行强制核对仓库固定公共证书，因此 QA 签名不会被发布成正式 APK。

## 开发分支构建与安装

在独立工作区执行以下验证，均通过：

| 检查 | 结果 |
| --- | --- |
| `npm ci`、`npm run check:android-release` | 依赖安装与正式发布保护规则通过 |
| `npm run android:prepare`、`node scripts/check-mobile-bundle.mjs` | 课程构建、Android assets 准备完成，173 个文件哈希通过 |
| `actionlint .github/workflows/android.yml .github/workflows/android-release.yml` | 两个 workflow 静态检查通过 |
| `./gradlew --no-daemon testDebugUnitTest lintRelease assembleRelease` | 构建成功，JVM 5/5，0 failures、0 errors |
| `node scripts/android-release.mjs bundle` | 实际 `apksigner` / `aapt` 校验通过，产出 APK、SHA256SUMS 和公开元数据 |
| `adb install -r` 覆盖安装开发分支正式签名包 | Android 15 / API 35 独立模拟器安装成功 |
| 飞行模式下重新打开开发分支 APK | 首页、29 个章节入口、本地课程与 App 版本信息正常；设备 `Active default network: none` |
| Android crash buffer | 本次验收未出现 crash 记录 |

开发分支验证包对应提交：`968b6148fe545a2b2af3b868ed75d33fd830c05e`。

- 包名：`io.llminfra.explorer`，App `1.0.0`，versionCode `1`，minSdk `26`，targetSdk `35`；Release 包不含 debuggable 标记。
- 课程内容 ID：`417b5311d0a8af7b5e5c`。
- 本地开发分支 APK：20,260,965 字节，SHA256 `7d38486b2ba9f217075f1e99da192cf77bdc2e1c3b8500800838ddc0338d18b5`。
- 正式公共证书 SHA256：`27032a995db415dd7742ca9678b4c19823278e7524466fbf09eadad5ef115db2`。

## 已有正式发布的端到端证据

[Publish Android Release #1](https://github.com/skyliulu/LLM-Infra-Explorer/actions/runs/48321014784) 已成功完成：恢复四项 Secrets → 构建与测试 → 核对正式证书 → 上传三个资产 → 发布并设置 Latest → 移除 runner 临时私钥。

- [Android 1.0.0 Release](https://github.com/skyliulu/LLM-Infra-Explorer/releases/tag/android-v1.0.0) 已发布，三个资产为 `LLM-Infra-Explorer.apk`、`LLM-Infra-Explorer-release.json`、`SHA256SUMS`。
- 从固定 Latest 下载入口实测 HTTP 200，下载的 APK 为 20,260,965 字节，SHA256 `cb1a7e0f1fdfaa8393c090c750b5860917f32a614ab02a9b5fae4b44762a5a32`；APK 和元数据的 `SHA256SUMS` 均通过。
- 下载包的 `apksigner verify --verbose --print-certs` 通过，RSA-4096 证书与仓库固定指纹一致；`aapt dump badging` 确认包名、1.0.0 / versionCode 1 及非 debuggable 构建。
- 已发布包在独立 Android 15 模拟器上首次安装成功。安装前开启飞行模式、关闭无线网络，首次启动显示完整中文首页与 29 个章节；可进入 LLM Inference、搜索并进入 Model Loading，权重目录与 Shape 正常显示。
- 此后用同证书的本地开发分支 APK 覆盖安装成功，离线重新打开正常，课程版本保持一致。

两份 APK 的 SHA256 分别记录；不能用本地构建的 SHA256 代替 GitHub 发布资产的校验值。

## 截图

截图来自真实 Android 15 模拟器原生窗口，顶部飞机图标可见。前两张为从 GitHub 下载的已发布包；第三张为本地开发分支 APK 覆盖安装后重新打开的版本信息。

| 离线中文首页 | 离线 Model Loading | 开发分支版本信息 |
| --- | --- | --- |
| ![离线中文首页](release-evidence/offline-first-launch.png) | ![离线模型加载章节](release-evidence/offline-model-loading.png) | ![开发分支离线版本信息](release-evidence/development-offline-version.png) |

## 发布契约

`android-v*` 标签或 main 上的手动运行 → 验证标签与 main 祖先关系 → 构建课程 → 恢复仓库 Secrets 中的正式密钥 → 测试与签名构建 → 校验证书和 APK 信息 → 比较上一正式版版本号及证书 → 上传到草稿 → 发布并设置 Latest。

固定下载入口（已有 1.0.0 发布资产，当前可用）：

[下载最新 APK](https://github.com/skyliulu/LLM-Infra-Explorer/releases/latest/download/LLM-Infra-Explorer.apk)

只有正式发布 job 有仓库写权限。已发布版本不覆盖；失败草稿可在同一提交上重试，失败发布不会替换原 Latest。签名配置见 [android/README.md](../../android/README.md)。

## 边界

本次重新提交只用于 review，不合并、不触发新正式发布，也不覆盖已有资产。已有云端成功运行属于上面单独列出的历史发布证据；新 PR 的 CI 结果应以该 PR 当前 head 的检查为准。

安装与离线阅读实测覆盖 Android 15 / API 35 模拟器，未声称覆盖所有 Android 8.0+ 真机。课程在线更新的 28 章 → 下载/校验 → 切换为 29 章 → 飞行模式阅读流程已在 #25 发布后的验收中完成，本次未重复更新流程。
