# Android 发版操作单（仓库管理员）

供路辰或接手发布的仓库管理员使用。目标是：准备签名 → 代码通过 PR 合并 → 运行发布流水线 → 下载可安装的 APK。

## 先核对发布仓库

管理员权限属于具体仓库。`skyliulu/LLM-Infra-Explorer` 与 `jianlanzl96-carin/LLM-Infra-Explorer` 是两个不同仓库；一个仓库的管理员权限不会自动变成另一个仓库的管理员权限。

先打开实际发布仓库的 `Settings → Secrets and variables → Actions`。必须能够看到这个页面，才能配置签名。若返回 404，先核对账号和仓库，暂不创建发布标签。

## 一次性准备

1. 找到正式签名的私有备份。当前机器默认保存在 `~/.config/llm-infra-explorer/android-signing/`，包括 `release.jks` 与 `signing.json`。它们不在代码仓库中；换机器发布时须由签名保管人移交私有备份。
2. 在发布仓库创建以下四项 **Repository secrets**。它们只需配置一次，不是每次发版都重新生成。

| Secret 名称 | 填什么 |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | `release.jks` 整个文件的 Base64 编码 |
| `ANDROID_KEYSTORE_PASSWORD` | `signing.json` 中的同名值 |
| `ANDROID_KEY_ALIAS` | `signing.json` 中的同名值 |
| `ANDROID_KEY_PASSWORD` | `signing.json` 中的同名值 |

3. 确认密钥对应的公共证书指纹与 `android/signing-certificate.sha256` 一致。仓库中的是公共指纹，不是可用于签名的私钥。不能把私钥文件、Base64 或密码提交到 PR。
4. 确认 Android CI 通过。PR CI 使用临时测试签名；它不证明正式 Secrets 已经配置，也不会自动发布。

## 发布首版

本仓库的 `android-v1.0.0` 已发布，APK、标签和签名配置在 main 恢复到 #25 后保留。重新审核、合并发布配置不会重发 1.0.0。不要重复创建或移动该标签，也不要覆盖其资产；下次外壳发版应按“后续发版”提升版本。以下首版步骤供尚无任何正式 Release 的仓库首次配置时使用。

1. 通过 PR 合并 Android CI 修复与 Release 配置。代码不直接推送 main/master。
2. 确认 main 中 `android/version.json` 为 `versionName: 1.0.0`、`versionCode: 1`。
3. 在合并后的 main 提交创建并推送版本标签：

```bash
git switch main
git pull --ff-only
git tag android-v1.0.0
git push origin android-v1.0.0
```

`origin` 必须是上面核对过的发布仓库。这一步只推送版本标签，不直接修改 main/master。发布 workflow 会拒绝不属于 main 历史的标签。

4. 打开 Actions → **Publish Android Release**，等到构建、签名校验、资产上传和发布步骤全部成功。
5. 打开 Releases，确认新版本是正式版本且标记 **Latest**，并有三个文件：`LLM-Infra-Explorer.apk`、`SHA256SUMS`、`LLM-Infra-Explorer-release.json`。
6. 固定下载地址为 `https://github.com/<发布仓库>/releases/latest/download/LLM-Infra-Explorer.apk`。首次成功发版后才生效。
7. 在 Android 8.0+ 设备安装 APK，断网打开课程，再联网检查内容更新。首次从 debug 体验包换到正式签名需要卸载体验包；后续正式版保持相同签名，可覆盖安装。

## 后续发版

- 只修改课程内容：通过 PR 合并后，Pages 发布课程包；App 在更多菜单中检查、下载并打开新课程，不需要重新安装 APK。
- 修改安卓外壳：通过 PR 同时修改代码、提升 `versionName` 并递增 `versionCode`；合并后推送对应 `android-v*` 标签。
- 不覆盖已经发布的标签和 APK；新版本的证书必须与上一正式版相同。

## 发布失败时

| 现象 | 检查 |
| --- | --- |
| `Missing Actions secret` | 四项 Secrets 是否都在实际发布仓库；不能填到别的 fork。 |
| 密钥打不开、密码错误 | Base64 是否完整、alias 和两个密码是否对应当前 keystore。 |
| 证书不一致 | 是否误用了临时 CI / debug 密钥；核对正式备份和公共指纹。 |
| 标签与版本不一致 | 标签必须精确等于 `android-v` 加 `versionName`。 |
| 版本号未递增 | 修改版本配置，经 PR 合并后使用新的标签。 |
| 上传中断，只剩草稿 | 保留草稿，在 main 手动运行 workflow，填写同一标签；只允许重试同一提交的草稿。 |
| 固定下载地址 404 | 首个正式 Release 是否已经成功发布，且 APK 文件名与 Latest 标记是否正确。 |

完整技术说明与本地构建命令见 [android/README.md](../../android/README.md)。
