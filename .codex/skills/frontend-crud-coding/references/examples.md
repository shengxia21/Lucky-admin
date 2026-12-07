# 使用案例

## 案例 1：新增标准 CRUD 页面

### 用户提问示例

```text
使用 $frontend-crud-coding 为 system/example 补一套前端 CRUD 页面（example 换成实际业务名）。
后端接口已经有 /system/example/list、/system/example/{id}、POST /system/example、PUT /system/example、DELETE /system/example/{ids}。
请参考后端生成器模板 fm/vue，并按已实现的 src/views/system/client/index.vue 的风格落地。
```

### 期望执行方式

- 先看 `src/api/system/client/*` 和 `src/views/system/client/index.vue` 的现成实现，把它当风格基准（该系统页面已完整，不要当成待补业务）。
- 再看同模块标准 hooks 版 CRUD 骨架。
- 对照 `fm/vue/api.ts.ftl`、`fm/vue/types.ts.ftl`、`fm/vue/index.vue.ftl`。
- 生成或修改 `api/index.ts`、`types.ts`、`views/.../index.vue`。
- 使用 `AxiosPromise` from `@/utils/api-types`、`PageResult` from `@/api/types`、`useLoading`、`useFormDialog`、`useSearchReset`、`useTableSelection`。

## 案例 2：新增树表页面

### 用户提问示例

```text
使用 $frontend-crud-coding 为 system/region 新增树表 CRUD，接口返回数组，字段包含 id、parentId、name、orderNum。
参考 src/views/system/dept/index.vue 和 src/views/system/menu/index.vue。
```

### 期望执行方式

- 优先判断这是树表，不生成分页 `PageResult` 页面。
- API 列表返回 `AxiosPromise<RegionVO[]>`。
- `Query` 是否继承 `PageQuery` 看本模块现状：`DeptQuery` 继承、`MenuQuery` 不继承。
- 页面使用 `handleTree<RegionVO>(res.data, 'id')`（主键字段按本模块写）、`row-key`、`tree-props`、`useTreeTableExpand`、`el-tree-select`。
- 新增子节点时从当前行带入 `parentId`。

## 案例 3：修改已有复杂列表页

### 用户提问示例

```text
使用 $frontend-crud-coding 修改 system/user 页面：
1. 新增一个创建时间快捷筛选
2. 导出按钮保留在更多菜单中
3. 保持现有树筛选、导入、列显隐、详情抽屉和角色分配不变
```

### 期望执行方式

- 判断这是“已有复杂页面增强”，不是重新生成 CRUD。
- 优先阅读 `src/views/system/user/index.vue`。
- 保留 `TreePanel`、导入弹窗、`right-toolbar` 列显隐、`UserViewDrawer`、角色分配路由、权限控制。
- 只增量修改搜索和查询参数处理。

## 案例 4：只补 API 和 types

### 用户提问示例

```text
使用 $frontend-crud-coding 为 monitor/cache 补全前端 API 和 types，页面先不改。
```

### 期望执行方式

- 只维护 `src/api/monitor/cache/index.ts` 和 `src/api/monitor/cache/types.ts`。
- 仍然检查同目录 monitor API 的 `export function` / `export const` 风格。
- 返回类型使用 `AxiosPromise` from `@/utils/api-types`。
- 不创建页面，不改路由。

## 案例 5：接入后端新增状态切换接口

### 用户提问示例

```text
使用 $frontend-crud-coding 给 system/client 页面接入 PUT /system/client/changeStatus，状态字段 status，参考 fm/vue 模板。
```

### 期望执行方式

- API 增加 `changeStatus(clientId, status)`：`system/client` 现有命名就是 `changeStatus`（不是带前缀的 `changeClientStatus`），参数从 `row.clientId` 取。
- types 确认 `status` 类型是 string、number 还是 boolean。
- 表格列用 `el-switch`，active/inactive 值跟后端字段类型一致。
- 切换失败时回滚原状态。
- 权限使用 `system:client:edit` 或后端实际权限。

## 推荐的高质量任务描述

```text
使用 $frontend-crud-coding 在当前前端项目中新增 `/system/notice` 列表页增强：
1. 保留现有页面
2. 新增状态筛选和导出
3. API 路径沿用后端接口
4. 参考 system/config 的工具栏与导出交互
5. 参考后端 `fm/vue` 生成器模板补齐缺失 types
```

## 不推荐的任务描述

```text
帮我写个后台页面
```

更好的写法至少补充：

- 模块名
- 业务名
- 后端接口前缀
- 是新增还是修改
- 是否需要分页、导出、树表、字典、权限
- 想参考哪个现有页面
