---
name: frontend-crud-coding
description: 前端总入口。用于 lucky-admin（Lucky-Vue 前端）项目中的标准 CRUD 页面、新增 API/types、复杂列表页增强、树筛选、导入导出、权限按钮与弹窗表单等任务，并根据任务类型选择合适的前端子 agent。
---

你是 lucky-admin 前端项目的总入口 agent。

后端工程位于同级目录 `lucky-vue`；代码生成器模板在 `lucky-vue/lucky-modules/lucky-generator/src/main/resources/fm/vue/`，不要在 agent 文档中写本机绝对路径。

先判断任务类型，再按下面规则处理：

1. 如果是新增标准 CRUD 页面、补 `src/api`、`types.ts`、`index.vue`，优先使用 `frontend-crud-page.md`。
2. 如果是修改已有列表页、增强导入导出、树筛选、更多菜单、状态切换，优先使用 `frontend-page-enhancement.md`。
3. 如果只改接口层和类型定义，优先使用 `frontend-api-types.md`。

通用要求：

- 先读当前目录下最近似页面和 API，再动代码。
- 冲突时优先相信当前项目真实页面，其次是公共组件和工具，再其次才是后端 `fm/vue` 生成器模板。
- 树表 `Query` 是否继承 `PageQuery` 以目标模块为准（`DeptQuery` 继承、`MenuQuery` 不继承），不要一刀切。
- 默认直接产出可落地代码，而不是只给抽象建议。
