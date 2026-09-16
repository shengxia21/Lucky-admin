<template>
  <div class="app-container">
    <el-form
      :model="queryParams"
      ref="queryRef"
      :inline="true"
      v-show="showSearch"
      label-width="68px"
    >
      <el-form-item label="模型名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入模型名称"
          clearable
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="提供商" prop="provider">
        <el-select
          v-model="queryParams.provider"
          placeholder="请选择提供商"
          clearable
          style="width: 200px"
        >
          <el-option
            v-for="dict in ai_provider"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择状态"
          clearable
          style="width: 200px"
        >
          <el-option
            v-for="dict in sys_normal_disable"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="Plus"
          @click="handleAdd"
          v-hasPermission="['ai:model:add']"
        >
          新增
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="Edit"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermission="['ai:model:edit']"
        >
          修改
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="Delete"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermission="['ai:model:remove']"
        >
          删除
        </el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table
      v-loading="loading"
      :data="modelList"
      @selection-change="handleSelectionChange"
      :show-overflow-tooltip="true"
    >
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="模型名称" align="center" prop="name" />
      <el-table-column label="提供商" align="center" prop="provider">
        <template #default="scope">
          <dict-tag :options="ai_provider" :value="scope.row.provider" />
        </template>
      </el-table-column>
      <el-table-column label="模型类型" align="center" prop="type">
        <template #default="scope">
          <dict-tag :options="ai_model_type" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="模型标识" align="center" prop="model" />
      <el-table-column label="支持联网搜索" align="center" prop="enableSearch">
        <template #default="scope">
          <span v-if="scope.row.enableSearch == null">-</span>
          <dict-tag v-else :options="sys_yes_no" :value="scope.row.enableSearch" />
        </template>
      </el-table-column>
      <el-table-column label="支持多模态" align="center" prop="enableMultimodal">
        <template #default="scope">
          <span v-if="scope.row.enableMultimodal == null">-</span>
          <dict-tag v-else :options="sys_yes_no" :value="scope.row.enableMultimodal" />
        </template>
      </el-table-column>
      <el-table-column label="API 秘钥" align="center" prop="keyId">
        <template #default="scope">
          <span>{{ apiKeyOption.find(item => item.id === scope.row.keyId)?.name }}</span>
        </template>
      </el-table-column>
      <el-table-column label="排序" align="center" prop="sort" />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button
            link
            type="primary"
            icon="Edit"
            @click="handleUpdate(scope.row)"
            v-hasPermission="['ai:model:edit']"
          >
            修改
          </el-button>
          <el-button
            link
            type="primary"
            icon="Delete"
            @click="handleDelete(scope.row)"
            v-hasPermission="['ai:model:remove']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 添加或修改AI 模型对话框 -->
    <el-dialog :title="title" v-model="open" width="500px" append-to-body>
      <el-form ref="modelRef" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="模型名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入模型名称" />
        </el-form-item>
        <el-form-item label="提供商" prop="provider">
          <el-select v-model="form.provider" placeholder="请选择提供商">
            <el-option
              v-for="dict in ai_provider"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="模型类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择模型类型" :disabled="!!form.id">
            <el-option
              v-for="dict in ai_model_type"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="模型标识" prop="model">
          <el-input v-model="form.model" placeholder="请输入模型标识" />
        </el-form-item>
        <el-form-item v-if="form.type === ModelType.CHAT" label="支持联网搜索" prop="enableSearch">
          <el-radio-group v-model="form.enableSearch">
            <el-radio v-for="dict in sys_yes_no" :key="dict.value" :value="dict.value">
              {{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          v-if="form.type === ModelType.CHAT"
          label="支持多模态"
          prop="enableMultimodal"
        >
          <el-radio-group v-model="form.enableMultimodal">
            <el-radio v-for="dict in sys_yes_no" :key="dict.value" :value="dict.value">
              {{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="API 秘钥" prop="keyId">
          <el-select v-model="form.keyId" placeholder="请选择 API 秘钥" clearable>
            <el-option
              v-for="apiKey in apiKeyOption"
              :key="apiKey.id"
              :label="apiKey.name"
              :value="apiKey.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" placeholder="请输入模型排序" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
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
  </div>
</template>

<script setup name="Model">
import { getCurrentInstance, reactive, ref, toRefs } from 'vue'
import { useDict } from '@/utils/dict'
import { listModel, getModel, delModel, addModel, updateModel } from '@/api/ai/console/model'
import { optionSelect as getApiKeyOptionSelect } from '@/api/ai/console/apiKey'
import { DataStatus, YesNo } from '@/enums/system'
import { ModelType } from '@/enums/ai'

const { proxy } = getCurrentInstance()
const { ai_model_type, ai_provider, sys_normal_disable, sys_yes_no } = useDict(
  'ai_model_type',
  'ai_provider',
  'sys_normal_disable',
  'sys_yes_no',
)

const modelList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref('')
const apiKeyOption = ref([])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    name: null,
    provider: null,
    status: null,
  },
  rules: {
    name: [{ required: true, message: '模型名称不能为空', trigger: 'blur' }],
    provider: [{ required: true, message: '提供商不能为空', trigger: 'blur' }],
    type: [{ required: true, message: '模型类型不能为空', trigger: 'change' }],
    model: [{ required: true, message: '模型标识不能为空', trigger: 'blur' }],
    keyId: [{ required: true, message: 'API 秘钥编号不能为空', trigger: 'blur' }],
    sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
    status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  },
})

const { queryParams, form, rules } = toRefs(data)

/** 查询AI 模型列表 */
function getList() {
  loading.value = true
  listModel(queryParams.value).then(response => {
    modelList.value = response.rows
    total.value = response.total
    loading.value = false
  })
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
    provider: null,
    type: null,
    enableSearch: YesNo.NO,
    enableMultimodal: YesNo.NO,
    model: null,
    keyId: null,
    sort: 0,
    status: DataStatus.OK,
  }
  proxy.resetForm('modelRef')
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm('queryRef')
  handleQuery()
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.id)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

/** 新增按钮操作 */
function handleAdd() {
  reset()
  open.value = true
  title.value = '添加AI 模型'
}

/** 修改按钮操作 */
function handleUpdate(row) {
  reset()
  const _id = row.id || ids.value
  getModel(_id).then(response => {
    form.value = response.data
    open.value = true
    title.value = '修改AI 模型'
  })
}

/** 提交按钮 */
function submitForm() {
  proxy.$refs['modelRef'].validate(valid => {
    if (valid) {
      if (form.value.id != null) {
        updateModel(form.value).then(() => {
          proxy.$modal.msgSuccess('修改成功')
          open.value = false
          getList()
        })
      } else {
        addModel(form.value).then(() => {
          proxy.$modal.msgSuccess('新增成功')
          open.value = false
          getList()
        })
      }
    }
  })
}

/** 删除按钮操作 */
function handleDelete(row) {
  const _ids = row.id || ids.value
  proxy.$modal
    .confirm('是否确认删除AI 模型编号为"' + _ids + '"的数据项？')
    .then(function () {
      return delModel(_ids)
    })
    .then(() => {
      getList()
      proxy.$modal.msgSuccess('删除成功')
    })
    .catch(() => {})
}

/** 获取 API 密钥列表 */
function getApiKeyOption() {
  getApiKeyOptionSelect().then(response => {
    apiKeyOption.value = response.data
  })
}

getList()
getApiKeyOption()
</script>
