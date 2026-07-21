<template>
  <el-dialog title="设定" v-model="open" width="40%" draggable destroy-on-close>
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="110px"
      v-loading="loading"
    >
      <el-form-item label="对话标题" prop="title">
        <el-input
          v-model="form.title"
          placeholder="请输入对话标题"
        />
      </el-form-item>
      <el-form-item label="温度参数" prop="temperature">
        <el-slider
          v-model="form.temperature"
          :min="0"
          :max="2"
          :step="0.1"
          :format-tooltip="value => Number(value).toFixed(1)"
          show-input
        />
      </el-form-item>
      <el-form-item label="回复Token数" prop="maxTokens">
        <el-slider
          v-model="form.maxTokens"
          :min="2000"
          :max="8192"
          :step="1"
          show-input
        />
      </el-form-item>
      <el-form-item label="携带消息数" prop="messageCount">
        <el-slider
          v-model="form.messageCount"
          :min="0"
          :max="30"
          :step="5"
          show-input
          show-stops
        />
      </el-form-item>
    </el-form>
    <div v-if="form.systemMessage" class="system-message-block">
      <div class="system-message-block-label">角色设定</div>
      <div class="system-message-block-message">{{ form.systemMessage }}</div>
    </div>
    <template #footer>
      <el-button @click="submitForm" type="primary">确 定</el-button>
      <el-button @click="open = false">取 消</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { getMyChatConversation, updateMyChatConversation } from '@/api/ai/chat/conversation'

const { proxy } = getCurrentInstance()

// 定义 success 事件，用于操作成功后的回调
const emit = defineEmits(['success'])

const open = ref(false)
const loading = ref(false)
const formRef = ref() // 表单 Ref

const data = reactive({
  form: {},
  rules: {
    title: [{ required: true, message: '对话标题不能为空', trigger: 'blur' }],
    temperature: [{ required: true, message: '温度参数不能为空', trigger: 'blur' }],
    maxTokens: [{ required: true, message: '回复数 Token 数不能为空', trigger: 'blur' }],
    messageCount: [{ required: true, message: '携带历史消息数不能为空', trigger: 'blur' }]
  }
})

const { form, rules } = toRefs(data)

/** 打开弹窗 */
const openForm = async (id) => {
  reset()
  open.value = true
  loading.value = true
  try {
    const response = await getMyChatConversation(id)
    form.value = response.data
  } finally {
    // 无论成功失败都恢复加载状态，避免弹窗卡死在 loading
    loading.value = false
  }
}

/** 提交表单 */
const submitForm = () => {
  // 校验表单
  formRef.value.validate(valid => {
    if (valid) {
      updateMyChatConversation(form.value).then(() => {
        proxy.$modal.msgSuccess('对话配置已更新')
        // 发送操作成功的事件
        emit('success', form.value.id)
        open.value = false
      })
    }
  })
}

/** 重置表单 */
const reset = () => {
  form.value = {
    id: undefined,
    title: undefined,
    systemMessage: undefined,
    temperature: 1,
    maxTokens: 2000,
    messageCount: 0
  }
  proxy.resetForm("formRef")
}

// 暴露 openForm 方法，用于打开弹窗
defineExpose({ openForm })
</script>

<style lang="scss" scoped>
.system-message-block {
  // 角色设定整体块：与表单保持一致的上下间距
  margin-top: 18px;

  &-label {
    margin-bottom: 8px;
    text-align: center;
    font-size: 14px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  &-message {
    // 自适应高度：内容短时贴合内容，内容长时限制最大高度并滚动
    max-height: 200px;
    overflow-y: auto;
    // 保留原始换行与空格，长单词自动换行
    white-space: pre-wrap;
    word-break: break-word;
    padding: 10px 12px;
    width: 100%;
    line-height: 1.6;
    font-size: 13px;
    color: var(--el-text-color-regular);
    background-color: var(--el-fill-color-light);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--el-border-radius-base);
  }
}
</style>
