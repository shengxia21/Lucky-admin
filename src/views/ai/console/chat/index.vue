<template>
  <div class="app-container">
    <el-form
      :model="conversationQueryParams"
      ref="queryRef"
      :inline="true"
      v-show="showSearch"
      label-width="68px"
    >
      <el-form-item label="用户编号" prop="userId">
        <el-select
          v-model="conversationQueryParams.userId"
          clearable
          placeholder="请选择用户"
          style="width: 200px"
        >
          <el-option
            v-for="item in userOption"
            :key="item.userId"
            :label="item.nickName"
            :value="item.userId"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="对话标题" prop="title">
        <el-input
          v-model="conversationQueryParams.title"
          placeholder="请输入对话标题"
          clearable
          @keyup.enter="handleConversationQuery"
        />
      </el-form-item>
      <el-form-item label="创建时间" style="width: 308px">
        <el-date-picker
          v-model="conversationDateRange"
          value-format="YYYY-MM-DD"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
        ></el-date-picker>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleConversationQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetConversationQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <right-toolbar
        v-model:showSearch="showSearch"
        @queryTable="getConversationList"
      ></right-toolbar>
    </el-row>

    <el-table
      v-loading="conversationLoading"
      :data="conversationList"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="用户" align="center" prop="userId" fixed="left">
        <template #default="scope">
          <span>{{ userOption.find(item => item.userId === scope.row.userId)?.nickName }}</span>
        </template>
      </el-table-column>
      <el-table-column label="对话标题" align="center" prop="title" width="180" fixed="left" />
      <el-table-column label="是否置顶" align="center" prop="pinned">
        <template #default="scope">
          <dict-tag :options="sys_yes_no" :value="scope.row.pinned" />
        </template>
      </el-table-column>
      <el-table-column label="角色头像" align="center" prop="avatar">
        <template #default="scope">
          <image-preview v-if="scope.row.avatar" :src="scope.row.avatar" :width="50" :height="50" />
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="角色设定" align="center" prop="persona" width="200">
        <template #default="scope">
          <span v-if="scope.row.persona">{{ scope.row.persona }}</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="携带消息数" align="center" prop="historyMessageCount" />
      <el-table-column label="消息总数" align="center" prop="messageTotal" />
      <el-table-column label="创建时间" align="center" prop="createTime" width="170">
        <template #default="scope">
          <span>{{ parseTime(scope.row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" align="center" prop="updateTime" width="170">
        <template #default="scope">
          <span>{{ parseTime(scope.row.updateTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        align="center"
        class-name="small-padding fixed-width"
        fixed="right"
      >
        <template #default="scope">
          <el-button link type="primary" icon="View" @click="handleViewMessage(scope.row)">
            消息
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="conversationTotal > 0"
      :total="conversationTotal"
      v-model:page="conversationQueryParams.pageNum"
      v-model:limit="conversationQueryParams.pageSize"
      @pagination="getConversationList"
    />

    <!-- 查看消息对话框 -->
    <el-dialog
      :title="messageDialogTitle"
      v-model="messageDialogVisible"
      width="80%"
      append-to-body
    >
      <el-form :model="messageQueryParams" ref="messageQueryRef" :inline="true" label-width="68px">
        <el-form-item label="消息内容" prop="content">
          <el-input
            v-model="messageQueryParams.content"
            placeholder="请输入消息内容"
            clearable
            @keyup.enter="handleMessageQuery"
          />
        </el-form-item>
        <el-form-item label="创建时间" style="width: 308px">
          <el-date-picker
            v-model="messageDateRange"
            value-format="YYYY-MM-DD"
            type="daterange"
            range-separator="-"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
          ></el-date-picker>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleMessageQuery">搜索</el-button>
          <el-button icon="Refresh" @click="resetMessageQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="messageLoading" :data="messageList" :show-overflow-tooltip="true">
        <el-table-column label="提供商" align="center" prop="provider" width="100" fixed="left">
          <template #default="scope">
            <dict-tag :options="ai_provider" :value="scope.row.provider" />
          </template>
        </el-table-column>
        <el-table-column label="模型标识" align="center" prop="model" width="160" fixed="left" />
        <el-table-column label="消息类型" align="center" prop="type" width="100" />
        <el-table-column label="角色设定" align="center" prop="systemMessage" width="200">
          <template #default="scope">
            <span v-if="scope.row.systemMessage">{{ scope.row.systemMessage }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="消息内容" align="center" prop="content" width="300" />
        <el-table-column label="思考内容" align="center" prop="reasoningContent" width="200">
          <template #default="scope">
            <span v-if="scope.row.reasoningContent">{{ scope.row.reasoningContent }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="提示词 Token 数量" align="center" prop="promptTokens" width="140">
          <template #default="scope">
            <span v-if="scope.row.promptTokens">{{ scope.row.promptTokens }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="生成 Token 数量" align="center" prop="completionTokens" width="140">
          <template #default="scope">
            <span v-if="scope.row.completionTokens">{{ scope.row.completionTokens }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="总 Token 数量" align="center" prop="totalTokens" width="140">
          <template #default="scope">
            <span v-if="scope.row.totalTokens">{{ scope.row.totalTokens }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" align="center" prop="createTime" width="170">
          <template #default="scope">
            <span>{{ parseTime(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="messageTotal > 0"
        :total="messageTotal"
        v-model:page="messageQueryParams.pageNum"
        v-model:limit="messageQueryParams.pageSize"
        @pagination="getMessageList"
      />
    </el-dialog>
  </div>
</template>

<script setup name="ChatManager">
import { getCurrentInstance, reactive, ref, toRefs } from 'vue'
import { useDict } from '@/utils/dict'
import { listConversation, listMessage } from '@/api/ai/console/chat'
import { optionSelect as getUserOptionSelect } from '@/api/system/user'

const { proxy } = getCurrentInstance()
const { sys_yes_no, ai_provider } = useDict('sys_yes_no', 'ai_provider')

// 用户下拉选项
const userOption = ref([])
const showSearch = ref(true)

/* ================ 对话列表相关 ================ */
const conversationList = ref([])
const conversationLoading = ref(true)
const conversationTotal = ref(0)
const conversationDateRange = ref([])

const conversationData = reactive({
  conversationQueryParams: {
    pageNum: 1,
    pageSize: 10,
    userId: null,
    title: null,
  },
})

const { conversationQueryParams } = toRefs(conversationData)

/** 查询AI 聊天对话列表 */
function getConversationList() {
  conversationLoading.value = true
  listConversation(
    proxy.addDateRange(conversationQueryParams.value, conversationDateRange.value),
  ).then(response => {
    conversationList.value = response.rows
    conversationTotal.value = response.total
    conversationLoading.value = false
  })
}

/** 对话列表搜索按钮操作 */
function handleConversationQuery() {
  conversationQueryParams.value.pageNum = 1
  getConversationList()
}

/** 对话列表重置按钮操作 */
function resetConversationQuery() {
  conversationDateRange.value = []
  proxy.resetForm('queryRef')
  handleConversationQuery()
}

/* ================ 消息列表弹框相关 ================ */
const messageDialogVisible = ref(false)
const messageDialogTitle = ref('')
const messageList = ref([])
const messageLoading = ref(true)
const messageTotal = ref(0)
const messageDateRange = ref([])

const messageData = reactive({
  messageQueryParams: {
    pageNum: 1,
    pageSize: 10,
    conversationId: null,
    content: null,
  },
})

const { messageQueryParams } = toRefs(messageData)

/** 查看对话下的消息，打开弹框并加载消息列表 */
function handleViewMessage(row) {
  messageDialogTitle.value = '对话消息 - ' + row.title
  // 重置消息查询条件并以当前对话编号作为过滤条件
  messageQueryParams.value = {
    pageNum: 1,
    pageSize: 10,
    conversationId: row.id,
    content: null,
  }
  messageDateRange.value = []
  messageDialogVisible.value = true
  getMessageList()
}

/** 查询AI 聊天消息列表 */
function getMessageList() {
  messageLoading.value = true
  listMessage(proxy.addDateRange(messageQueryParams.value, messageDateRange.value)).then(
    response => {
      messageList.value = response.rows
      messageTotal.value = response.total
      messageLoading.value = false
    },
  )
}

/** 消息列表搜索按钮操作 */
function handleMessageQuery() {
  messageQueryParams.value.pageNum = 1
  getMessageList()
}

/** 消息列表重置按钮操作 */
function resetMessageQuery() {
  messageDateRange.value = []
  proxy.resetForm('messageQueryRef')
  handleMessageQuery()
}

/* ================ 公共 ================ */
/** 获取用户下拉列表 */
function getUserOption() {
  getUserOptionSelect().then(response => {
    userOption.value = response.data
  })
}

getConversationList()
getUserOption()
</script>
