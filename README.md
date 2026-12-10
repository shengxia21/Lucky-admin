<h1 align="center" style="margin: 30px 0 30px; font-weight: bold;">Lucky-admin</h1>
<h4 align="center">Lucky-Vue 配套管理端 · Vue 3 + TypeScript + Element Plus</h4>
<p align="center">
	<a href="https://gitee.com/fushengxuyu/lucky-admin/stargazers"><img src="https://gitee.com/fushengxuyu/lucky-admin/badge/star.svg?theme=dark"></a>
	<a href="https://gitee.com/fushengxuyu/lucky-admin"><img src="https://img.shields.io/badge/lucky-v1.0.0--alpha.6-brightgreen.svg"></a>
	<a href="https://gitee.com/fushengxuyu/lucky-admin/blob/master/LICENSE"><img src="https://img.shields.io/github/license/mashape/apistatus.svg"></a>
</p>

> **当前进度**：与后端 `lucky-vue 1.0.0-alpha.6` 配套，模型接入、知识库与 RAG、智能体与工具、治理（资源授权 / 配额与用量 / 双链路审计 / 效果评测）页面均已落地。

## 能力现状

|    模块    | 页面 | 状态 |
|:--------:|------|:---:|
| **对话** | 对话（通用对话 / 知识库问答 / 智能体对话，流式输出 + Markdown 渲染 + 引用与工具过程展示） | 已实现 |
| **模型接入** | 厂商管理、模型管理、API 密钥、场景路由 | 已实现 |
| **知识管理** | 知识库、文档抽屉（上传 / 解析 / 重建索引）、检索测试 | 已实现 |
| **智能体与工具** | 智能体、工具管理、MCP 服务、审批中心 | 已实现 |
| **治理** | 运营概览（调用 / 成本 / 配额 / 审批 / 知识库 / 评测）、资源授权、配额与用量、调用审计（模型 / 工具双视图）、评测中心 | 已实现 |
| **基础底座** | 用户、角色、菜单、部门、字典、定时任务、代码生成等系统管理页面 | 已实现 |

状态说明：`已实现` 可直接使用；

已知缺口（与后端一致）：模型调用限流、检索重排（rerank）、会话持久化与多轮记忆、审批结果回填会话、扫描件 OCR 暂无前端入口。

## 🚀 快速体验

### 在线演示

|   平台   | 地址  | 账号             |
| :------: | ----- | ---------------- |
| 管理后台 | 暂无  | admin / admin123 |

### 项目源码

| 项目模块    | GitHub 仓库                                                  | Gitee 仓库                                                   | GitCode 仓库                                                      |
| ----------- | ------------------------------------------------------------ | ------------------------------------------------------------ | ----------------------------------------------------------------- |
| 🔧 后端服务 | [lucky-vue](https://github.com/shengxia21/Lucky-Vue.git)     | [lucky-vue](https://gitee.com/fushengxuyu/lucky-vue.git)     | [lucky-vue](https://gitcode.com/aimoyudexiaoyu/lucky-vue.git)     |
| 🛠️ 管理后台 | [lucky-admin](https://github.com/shengxia21/Lucky-admin.git) | [lucky-admin](https://gitee.com/fushengxuyu/lucky-admin.git) | [lucky-admin](https://gitcode.com/aimoyudexiaoyu/lucky-admin.git) |

## 环境要求

- **Node.js 20+**：前端开发环境
- **pnpm 10.13+**：前端依赖管理工具

## 前端运行

```bash
# 克隆项目
git clone https://gitee.com/fushengxuyu/lucky-admin.git

# 进入项目目录
cd lucky-admin

# 安装依赖
pnpm install --registry=https://registry.npmmirror.com

# 启动服务
pnpm run dev

# 构建测试环境 pnpm build:stage
# 构建生产环境 pnpm build:prod
# 前端访问地址 http://localhost:80
```

## 🤝 参与贡献

热烈欢迎社区贡献！无论您是资深开发者还是初学者，都可以为项目贡献力量 💪

### 贡献方式

1. **Fork** 项目到您的账户
2. **创建分支** (`git checkout -b feature/新功能名称`)
3. **提交代码** (`git commit -m '添加某某功能'`)
4. **推送分支** (`git push origin feature/新功能名称`)
5. **发起 Pull Request**

## 历史版本截图

以下截图来自 `v1.0.0-alpha`（master 分支）的旧版 AI 模块，与当前 `LangChain4j` 分支的实现已不一致，仅作历史参考。

<table>
    <tr>
        <td><img src=".image/AI对话1.png"/></td>
        <td><img src=".image/AI对话2.png"/></td>
    </tr>
    <tr>
        <td><img src=".image/AI角色对话1.png"/></td>
        <td><img src=".image/AI角色对话2.png"/></td>
    </tr>
    <tr>
        <td><img src=".image/API密钥.png"/></td>
        <td><img src=".image/模型配置.png"/></td>
    </tr>
</table>

## 🙏 特别鸣谢

感谢以下优秀的开源项目为本项目提供支持：

- [plus-ui](https://gitee.com/JavaLionLi/plus-ui.git) - 现代化的 Vue 后台管理模板
