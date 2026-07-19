<template>
  <el-dialog title="设定" v-model="open" width="40%" draggable destroy-on-close>
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="130px"
      v-loading="loading"
    >
      <el-form-item label="对话标题" prop="title">
        <el-input
          v-model="form.title"
          placeholder="请输入对话标题"
        />
      </el-form-item>
      <el-form-item label="角色设定" prop="systemMessage">
        <el-input
          type="textarea"
          v-model="form.systemMessage"
          :rows="5"
          placeholder="请输入角色设定"
        />
      </el-form-item>
      <el-form-item label="温度参数" prop="temperature">
        <el-input-number
          v-model="form.temperature"
          placeholder="请输入温度参数"
          :min="0"
          :max="2"
          :precision="2"
        />
      </el-form-item>
      <el-form-item label="回复数 Token 数" prop="maxTokens">
        <el-input-number
          v-model="form.maxTokens"
          placeholder="请输入回复数 Token 数"
          :min="0"
          :max="8192"
        />
      </el-form-item>
      <el-form-item label="携带历史消息数" prop="messageCount">
        <el-input-number
          v-model="form.messageCount"
          placeholder="请输入携带历史消息数"
          :min="0"
          :max="20"
        />
      </el-form-item>
    </el-form>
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
    const { data: conversation } = await getMyChatConversation(id)
    form.value = {
      id: conversation.id,
      title: conversation.title,
      systemMessage: conversation.systemMessage,
      temperature: conversation.temperature,
      maxTokens: conversation.maxTokens,
      messageCount: conversation.messageCount
    }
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
    temperature: undefined,
    maxTokens: undefined,
    messageCount: undefined
  }
  proxy.resetForm("formRef")
}

// 暴露 openForm 方法，用于打开弹窗
defineExpose({ openForm })
</script>
