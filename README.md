# SerenityAI

一个面向中文助眠场景的 Web 冥想应用。用户可以通过向导填写参数和补充描述，生成中文冥想脚本、场景视觉与 AI 旁白，并在浏览器中直接播放。

## 本地启动

```bash
pnpm install
pnpm dev
```

默认开发地址：`http://127.0.0.1:3000`

## 环境变量

参考 [`.env.example`](/Users/adam/docdoc/coding/tete/SerenityAI/.env.example)：

- `GLM_API_KEY`: 智谱 API Key
- `GLM_BASE_URL`: 默认 `https://open.bigmodel.cn/api/paas/v4`
- `GLM_CHAT_MODEL`: 文本模型
- `GLM_IMAGE_MODEL`: 图片模型
- `GLM_VOICE_MODEL`: 语音模型
- `GLM_MOCK_MODE`: 设为 `1` 时使用本地 fixture，不请求真实 GLM
- `GLM_MOCK_SCENARIO`: 默认 mock 场景，可选 `success` / `image_failure` / `voice_failure`

## 主要脚本

```bash
pnpm dev
pnpm lint
pnpm test
pnpm e2e
pnpm build
```

## Mock 模式

本项目已经内置了 `tests/fixtures/glm/` 里的 mock 数据。

- 本地联调 UI 时，可设置 `GLM_MOCK_MODE=1`
- E2E 默认通过 Playwright `webServer.env` 打开 mock 模式
- 在自由描述里加入 `__mock_image_failure__` 或 `__mock_voice_failure__`，可以触发对应失败路径

`voice_failure` 仅在首次语音生成时触发，点击“重试旁白生成”后会恢复成功链路。

## 本地数据

- 活跃 session 会保存到 `.data/sessions/`
- 最近播放历史保存在浏览器本地（IndexedDB，测试环境会回退到内存存储）

