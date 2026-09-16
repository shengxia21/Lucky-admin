<template>
  <el-dialog :title="title" v-model="open" width="700px" append-to-body>
    <el-form ref="roleRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="角色名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入角色名称" />
      </el-form-item>
      <el-form-item label="角色头像" prop="avatar">
        <image-upload v-model="form.avatar" :limit="1" />
      </el-form-item>
      <el-form-item label="角色设定" prop="persona">
        <el-input
          v-model="form.persona"
          type="textarea"
          placeholder="请输入角色设定"
          :autosize="{ minRows: 4, maxRows: 8 }"
        />
      </el-form-item>
      <el-form-item label="引用知识库" prop="knowledgeIds">
        <el-select v-model="form.knowledgeIds" placeholder="请选择知识库" clearable multiple>
          <el-option
            v-for="item in knowledgeOption"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="引用工具" prop="toolIds">
        <el-select v-model="form.toolIds" placeholder="请选择工具" clearable multiple>
          <el-option
            v-for="item in toolOption"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="引用 MCP" prop="mcpClientNames">
        <el-select v-model="form.mcpClientNames" placeholder="请选择 MCP" clearable multiple>
          <el-option
            v-for="dict in ai_mcp_client_name"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="是否公开" prop="isPublic" v-if="!isUser">
        <el-radio-group v-model="form.isPublic">
          <el-radio v-for="dict in sys_yes_no" :key="dict.value" :value="dict.value">
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="角色排序" prop="sort" v-if="!isUser">
        <el-input-number v-model="form.sort" :min="0" placeholder="请输入角色排序" />
      </el-form-item>
      <el-form-item label="开启状态" prop="status" v-if="!isUser">
        <el-radio-group v-model="form.status">
          <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue'
import { useDict } from '@/utils/dict'
import {
  getRole,
  addRole,
  updateRole,
  getMyRole,
  addMyRole,
  updateMyRole,
} from '@/api/ai/console/chatRole'
import { DataStatus, YesNo } from '@/enums/system'

const { proxy } = getCurrentInstance()
const { sys_yes_no, sys_normal_disable, ai_mcp_client_name } = useDict(
  'sys_yes_no',
  'sys_normal_disable',
  'ai_mcp_client_name',
)

const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调

/** 是否【我】自己创建，私有角色 */
const isUser = computed(() => {
  return formType.value === 'my-create' || formType.value === 'my-update'
})

const open = ref(false)
const title = ref('')
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const knowledgeOption = ref([]) // 知识库下拉列表
const toolOption = ref([]) // 工具下拉列表

const data = reactive({
  form: {},
  rules: {
    name: [{ required: true, message: '角色名称不能为空', trigger: 'blur' }],
    avatar: [{ required: true, message: '角色头像不能为空', trigger: 'blur' }],
    sort: [{ required: true, message: '角色排序不能为空', trigger: 'blur' }],
    persona: [{ required: true, message: '角色设定不能为空', trigger: 'blur' }],
    isPublic: [{ required: true, message: '是否公开不能为空', trigger: 'blur' }],
  },
})

const { form, rules } = toRefs(data)

/** 新增/修改按钮操作 */
function openDialog(type, id) {
  reset()
  formType.value = type
  title.value = id ? '修改AI 聊天角色' : '新增AI 聊天角色'
  if (id) {
    // 我的角色走私有接口，其余走管理端接口
    const roleRequest = isUser.value ? getMyRole : getRole
    roleRequest(id).then(response => {
      form.value = response.data
    })
  }
  open.value = true
}

// 取消按钮
function cancel() {
  open.value = false
  reset()
}

// 表单重置
function reset() {
  form.value = {
    id: null,
    name: null,
    avatar: null,
    persona: null,
    knowledgeIds: null,
    toolIds: null,
    mcpClientNames: null,
    isPublic: YesNo.NO,
    sort: 0,
    status: DataStatus.OK,
  }
  proxy.resetForm('roleRef')
}

/** 提交按钮 */
function submitForm() {
  proxy.$refs['roleRef'].validate(async valid => {
    if (valid) {
      if (formType.value === 'my-update') {
        await updateMyRole(form.value)
        proxy.$modal.msgSuccess('修改我的角色成功')
      } else if (formType.value === 'update') {
        await updateRole(form.value)
        proxy.$modal.msgSuccess('修改成功')
      } else if (formType.value === 'my-create') {
        await addMyRole(form.value)
        proxy.$modal.msgSuccess('新增我的角色成功')
      } else if (formType.value === 'create') {
        await addRole(form.value)
        proxy.$modal.msgSuccess('新增成功')
      }
      open.value = false
      emit('success')
    }
  })
}

// 提供 open 方法，用于打开弹窗
defineExpose({ openDialog })
</script>
