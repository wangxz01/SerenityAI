# SerenityAI

一个面向中文助眠场景的 Web 冥想应用。

用户可以通过简短向导填写时长、目标、语气、声音风格，并补充自由描述，系统会分两阶段生成内容：

- 先生成中文冥想脚本和摘要，供用户确认
- 再生成视觉素材、AI 旁白和字幕，并在浏览器中直接播放

当前版本是一个可运行的 MVP，重点覆盖睡前放松场景、中文内容生成、失败降级和本地历史记录。

## 功能概览

- 中文助眠冥想生成，支持表单向导 + 自由描述
- 先预览脚本，再确认生成成品
- 基于 GLM 的脚本、图片、语音生成链路
- 图片失败时自动回退到柔雾氛围背景
- 语音失败时保留文本内容，并支持单独重试旁白
- 本地历史记录，最近播放内容保存在浏览器 IndexedDB
- 内置 mock 模式，方便前端联调和端到端测试

## 技术栈

- `Next.js` + `React` + `TypeScript`
- `Vitest` + `Testing Library`
- `Playwright`
- `Zod`
- `IndexedDB`

## 页面结构

- `/`
  首页，展示产品主视觉、快捷入口和最近历史
- `/sessions/new`
  创建向导
- `/sessions/[id]/preview`
  脚本摘要预览与确认页
- `/sessions/[id]`
  播放页或失败恢复页

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

先复制一份本地环境文件：

```bash
cp .env.example .env.local
```

然后在 `.env.local` 中填写你的配置。

### 3. 启动开发环境

```bash
pnpm dev
```

默认地址：

```text
http://127.0.0.1:3000
```

## 环境变量

参考 [`./.env.example`](./.env.example)。

| 变量 | 说明 |
| --- | --- |
| `GLM_API_KEY` | 智谱 API Key |
| `GLM_BASE_URL` | 默认 `https://open.bigmodel.cn/api/paas/v4` |
| `GLM_CHAT_MODEL` | 文本模型，默认可用 `glm-4-air`，也可以按成本切换 |
| `GLM_IMAGE_MODEL` | 图片模型，默认 `glm-image` |
| `GLM_VOICE_MODEL` | 语音模型，默认 `glm-tts` |
| `GLM_MOCK_MODE` | 设为 `1` 时走本地 mock，不请求真实 GLM |
| `GLM_MOCK_SCENARIO` | 默认 mock 场景，可选 `success` / `image_failure` / `voice_failure` |
| `SERENITY_DATA_DIR` | 可选，自定义服务端 session 持久化目录 |

## 开发脚本

```bash
pnpm dev
pnpm lint
pnpm test
pnpm e2e
pnpm build
pnpm start
```

## 两种运行模式

### Mock 模式

适合前端联调、页面开发和测试。

```env
GLM_MOCK_MODE=1
```

说明：

- mock 数据位于 `tests/fixtures/glm/`
- Playwright E2E 默认通过 `webServer.env` 开启 mock 模式
- 在“自由描述”中加入 `__mock_image_failure__` 或 `__mock_voice_failure__` 可以主动触发失败路径
- `voice_failure` 只在首次语音生成时触发，点击“重试旁白生成”后会回到成功链路

### 真实 GLM 模式

适合联通真实脚本、图片和旁白生成链路。

```env
GLM_MOCK_MODE=0
GLM_API_KEY=your_api_key
```

说明：

- 如果 `GLM_API_KEY` 缺失，脚本阶段会直接失败
- 如果 GLM 账户余额不足或无可用资源包，页面会显示接口返回的真实错误文案
- 当前代码会对 `429` 和部分 `5xx` 做有限次数自动重试

## 目录结构

```text
src/
  app/                         Next.js 页面与 API Routes
  features/meditation/         领域模型、组件、hooks、客户端逻辑
  server/                      服务端 GLM 调用、session 编排、文件存储
tests/
  unit/                        单元测试
  integration/                 集成测试
  e2e/                         端到端测试
docs/superpowers/
  specs/                       设计文档
  plans/                       实施计划
```

## 数据与存储

当前版本有两类数据：

- 服务端生成状态
  保存到 `.data/sessions/`，默认使用本地文件系统
- 浏览器端最近历史
  保存到 IndexedDB

这意味着当前实现更适合：

- 本地开发
- 单机部署
- 有持久化磁盘的 Node 服务环境

## 部署说明

### 适合的部署方式

当前项目最适合部署到支持以下条件的 Node 环境：

- 可以运行 `Next.js` 服务端
- 有可写的本地文件系统或挂载卷
- 允许服务端在请求后继续完成媒体生成流程

可参考的通用部署流程：

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

部署前请确保：

- 已配置 `.env.local` 或等效生产环境变量
- `GLM_API_KEY` 可用
- 服务端持久化目录可写
- 反向代理或平台已正确暴露应用端口

### 不建议直接按当前版本部署到无状态 Serverless

当前代码不适合“开箱即用”部署到纯无状态 Serverless 平台，原因是：

- session 状态保存在本地文件系统
- 媒体生成依赖请求后的异步处理
- 本地磁盘在实例重启后可能丢失

如果你要部署到这类平台，需要至少替换两部分：

- 把 `src/server/meditation/file-session-store.ts` 换成数据库或对象存储
- 把媒体生成任务从当前进程内异步执行，改成队列或后台任务系统

## 生产化建议

如果你准备把它继续做成正式产品，建议优先补这几项：

- 把服务端 session 存储迁移到数据库
- 把音频和图片资源迁移到对象存储
- 增加登录与跨设备历史同步
- 为 GLM 调用增加更完整的速率限制和成本监控
- 为图片和语音链路加入更细粒度的重试与告警

## 常见问题

### 1. 页面提示 `缺少 GLM_API_KEY`

说明运行时没有读到真实环境变量。

请检查：

- 是否创建了 `.env.local`
- Key 是否填在 `.env.local`，而不是只填在 `.env.example`
- 修改环境变量后是否重启了开发服务器

### 2. 页面提示 `429`

当前版本会尽量把 GLM 的真实错误透传到 UI。

常见原因：

- 请求过于频繁
- 账户余额不足
- 没有可用资源包

如果错误文案包含“余额不足或无可用资源包”，那就不是前端 bug，而是 GLM 账户侧额度问题。

### 3. 为什么图片失败时还能播放

这是设计上的降级策略。

如果语音成功、图片失败，系统会自动切到柔雾氛围背景，保证这次 session 仍然可播放。

### 4. 为什么语音失败时不直接进入播放器

播放器依赖可播放音频。

当前版本在语音失败时会保留文本内容和摘要，并提供“重试旁白生成”入口，而不是误导用户进入一个无法播放的页面。

## 测试与验证

当前项目已覆盖：

- 单元测试
- API 与编排层集成测试
- Playwright 端到端测试

常用验证命令：

```bash
pnpm lint
pnpm test
pnpm build
pnpm e2e
```

## License

当前仓库尚未添加 license。

如果你准备公开开源，建议补一个明确的许可证，例如 `MIT`。
