# XinChao Chinese

[English](README.md) | [Tiếng Việt](README.vi.md)

XinChao Chinese 是一个中文入门学习应用，围绕发音、识字、表达和复习四条路径组织内容。它更像一个可练习的学习工作台，而不是单纯的资料展示页。

## 学习路径

**发音**

- 拼音基础
- 拼音组合
- 易混音训练

**识字**

- 汉字入门
- 汉字笔顺
- 汉字组词

**表达**

- 基础句型
- 高频词汇
- 短句 / 课文

**复习**

- 易错本
- 学习进度

## 已实现功能

- 交互式拼音字母表，覆盖 23 个声母和 24 个韵母。
- 拼音组合音节表，覆盖 418 个普通话有效音节。
- 本地发音音频，已从开源拼音音频资源中匹配和补充。
- 易混音训练，包含最小对立音、听辨练习 UI、跟读练习 UI 和学习状态操作。
- HSK 字典按等级拆分加载，支持完整浏览。
- 汉字学习模块，包含拼音、释义、例词和笔顺练习。
- 表达模块，包含句型模板、语法点和场景课文。
- 本地学习进度记录，支持未学、学习中、易错、已掌握。
- 支持 Docker + nginx 生产部署。

## MVP 边界

- 暂不包含账号系统。
- 暂不包含后端和云端同步。
- 学习状态存储在浏览器 `localStorage`。
- 听辨和跟读模块目前先提供训练流程 UI，后续可接入语音识别或评分。
- HSK 字典 JSON 放在 `public/data/hsk-dictionary` 下，避免打包进前端 JS。

## 技术栈

- React
- TypeScript
- Vite
- Hanzi Writer
- nginx
- Docker

## 本地运行

```bash
npm install
npm run dev
```

默认本地开发地址：

```text
http://localhost:5174/
```

## 生产构建

```bash
npm run build
```

## Docker 部署

```bash
docker compose up -d --build
```

默认 Docker 访问地址：

```text
http://localhost:8080/
```

## 音频来源

拼音音频参考并整合自：

- https://github.com/zispace/hanyu-pinyin-audio

## License

当前项目尚未声明许可证。如需公开分发或接受外部贡献，建议先补充 License。
