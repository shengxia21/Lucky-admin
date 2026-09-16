<template>
  <div class="chat-role-list">
    <!-- 搜索与添加 -->
    <div class="chat-role-list-toolbar">
      <el-input
        v-model="queryParams.name"
        class="chat-role-list-search"
        size="default"
        placeholder="请输入搜索的内容"
        :suffix-icon="Search"
        clearable
        @change="handleSearch"
      />
      <el-button
        v-if="roleType === 'my'"
        type="primary"
        class="chat-role-list-add-btn"
        @click="handleAddRole"
      >
        <el-icon class="chat-role-list-add-btn-icon"><User /></el-icon>
        添加角色
      </el-button>
    </div>

    <!-- 角色卡片列表 -->
    <div class="chat-role-list-content" v-loading="loading">
      <el-empty v-if="roleList.length === 0" description="暂无数据" />
      <div v-for="role in roleList" v-else :key="role.id" class="chat-role-list-card">
        <!-- 更多操作 -->
        <div v-if="roleType === 'my'" class="chat-role-list-card-header">
          <el-dropdown @command="handleMoreClick">
            <span class="chat-role-list-card-more">
              <el-icon><More /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item :command="['edit', role]">
                  <el-icon><Edit /></el-icon>
                  编辑
                </el-dropdown-item>
                <el-dropdown-item :command="['delete', role]" style="color: var(--el-color-danger)">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>

        <!-- 头像与信息 -->
        <div class="chat-role-list-card-body">
          <image-preview :src="role.avatar" :width="75" :height="75" />
          <div class="chat-role-list-card-info">
            <div class="chat-role-list-card-name">{{ role.name }}</div>
            <div class="chat-role-list-card-meta">
              <span class="chat-role-list-card-meta-item">
                <el-icon><Reading /></el-icon>
                知识库 {{ role.knowledgeIds?.length || 0 }}个
              </span>
              <span class="chat-role-list-card-meta-item">
                <el-icon><Tools /></el-icon>
                工具 {{ role.toolIds?.length || 0 }}个
              </span>
              <span class="chat-role-list-card-meta-item">
                <el-icon><Connection /></el-icon>
                MCP {{ role.mcpClientNames?.length || 0 }}个
              </span>
            </div>
          </div>
        </div>

        <!-- 系统消息 -->
        <div class="chat-role-list-card-footer">
          <div class="chat-role-list-card-system-label">系统消息</div>
          <div class="chat-role-list-card-system-content" :title="role.persona">
            {{ role.persona }}
          </div>
        </div>

        <!-- 使用按钮 -->
        <div class="chat-role-list-card-actions">
          <el-button type="primary" size="default" round @click="handleUseClick(role)">
            使用
          </el-button>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 角色表单对话框 -->
    <chat-role-form ref="formRef" @success="getList" />
  </div>
</template>

<script setup>
import { getCurrentInstance, onMounted, reactive, ref } from 'vue'
import ChatRoleForm from '@/views/ai/console/chatRole/ChatRoleForm.vue'
import { listMyRole, delMyRole } from '@/api/ai/console/chatRole'
import { Search } from '@element-plus/icons-vue'
import { YesNo } from '@/enums/system'

const { proxy } = getCurrentInstance()

const props = defineProps({
  roleType: {
    type: String,
    required: true,
    validator: value => ['my', 'public'].includes(value),
  },
})

const emits = defineEmits(['onUse'])

const loading = ref(false)
const total = ref(0)
const roleList = ref([])
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  name: '',
})

const formRef = ref()

/** 获取角色列表 */
const getList = () => {
  loading.value = true
  const params = {
    ...queryParams,
    isPublic: props.roleType === 'public' ? YesNo.YES : YesNo.NO,
  }
  listMyRole(params).then(response => {
    roleList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

/** 搜索 */
const handleSearch = () => {
  queryParams.pageNum = 1
  getList()
}

/** 添加角色 */
const handleAddRole = () => {
  formRef.value.openDialog('my-create', null)
}

/** 更多操作：编辑、删除 */
const handleMoreClick = data => {
  const type = data[0]
  const role = data[1]
  if (type === 'delete') {
    handleDeleteRole(role)
  } else {
    formRef.value.openDialog('my-update', role.id)
  }
}

/** 删除角色 */
const handleDeleteRole = role => {
  proxy.$modal
    .confirm('是否确认删除角色名为"' + role.name + '"的数据项？')
    .then(() => {
      return delMyRole(role.id)
    })
    .then(() => {
      getList()
      proxy.$modal.msgSuccess('删除成功')
    })
    .catch(() => {})
}

/** 使用角色 */
const handleUseClick = role => {
  emits('onUse', role)
}

/** 刷新 */
const refresh = () => {
  queryParams.pageNum = 1
  queryParams.name = ''
  getList()
}

defineExpose({ refresh })

onMounted(() => {
  getList()
})
</script>

<style lang="scss" scoped>
.chat-role-list {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px;

  .chat-role-list-toolbar {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    margin-bottom: 12px;

    .chat-role-list-search {
      width: 240px;
    }

    .chat-role-list-add-btn {
      margin-left: 12px;

      .chat-role-list-add-btn-icon {
        margin-right: 5px;
      }
    }
  }

  .chat-role-list-content {
    flex: 1;
    min-height: 0;
    overflow: auto;
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    align-content: start;
    padding: 0 10px 20px 0;

    .chat-role-list-card {
      border-radius: var(--el-border-radius-base);
      border: 1px solid var(--el-border-color-light);
      background: var(--el-bg-color);
      transition: box-shadow 0.2s;

      &:hover {
        box-shadow: var(--el-box-shadow-light);
      }

      .chat-role-list-card-header {
        display: flex;
        justify-content: flex-end;
        padding: 12px 14px 0 0;

        .chat-role-list-card-more {
          cursor: pointer;
          color: var(--el-text-color-secondary);
          transition: color 0.2s;

          &:hover {
            color: var(--el-color-primary);
          }
        }
      }

      .chat-role-list-card-body {
        display: flex;
        gap: 14px;
        padding: 16px 14px 16px;

        .chat-role-list-card-info {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;

          .chat-role-list-card-name {
            flex: 1;
            min-width: 0;
            font-size: 16px;
            font-weight: 600;
            color: var(--el-text-color-primary);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .chat-role-list-card-meta {
            flex-shrink: 0;
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 6px;

            .chat-role-list-card-meta-item {
              display: inline-flex;
              align-items: center;
              gap: 3px;
              font-size: 12px;
              color: var(--el-text-color-secondary);
              background: var(--el-fill-color-light);
              padding: 2px 8px;
              border-radius: var(--el-border-radius-small);

              .el-icon {
                font-size: 12px;
              }
            }
          }
        }
      }

      .chat-role-list-card-footer {
        padding: 0 14px 12px;

        .chat-role-list-card-system-label {
          font-size: 12px;
          font-weight: 500;
          color: var(--el-text-color-secondary);
          margin-bottom: 6px;
        }

        .chat-role-list-card-system-content {
          font-size: 13px;
          color: var(--el-text-color-regular);
          background: var(--el-fill-color-light);
          padding: 10px 12px;
          border-radius: var(--el-border-radius-base);
          overflow: hidden;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          line-clamp: 3;
          -webkit-box-orient: vertical;
        }
      }

      .chat-role-list-card-actions {
        display: flex;
        justify-content: flex-end;
        padding: 5px 14px 14px;
      }
    }
  }
}
</style>
