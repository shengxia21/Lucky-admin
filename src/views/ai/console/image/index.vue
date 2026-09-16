<template>
  <div class="app-container">
    <el-form
      :model="queryParams"
      ref="queryRef"
      :inline="true"
      v-show="showSearch"
      label-width="68px"
    >
      <el-form-item label="用户编号" prop="userId">
        <el-select
          v-model="queryParams.userId"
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
      <el-form-item label="生成状态" prop="generateStatus">
        <el-select
          v-model="queryParams.generateStatus"
          placeholder="请选择生成状态"
          clearable
          style="width: 200px"
        >
          <el-option
            v-for="dict in ai_generate_status"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="是否发布" prop="isPublic">
        <el-select
          v-model="queryParams.isPublic"
          placeholder="请选择是否发布"
          clearable
          style="width: 200px"
        >
          <el-option
            v-for="dict in sys_yes_no"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="创建时间" style="width: 308px">
        <el-date-picker
          v-model="dateRange"
          value-format="YYYY-MM-DD"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
        ></el-date-picker>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="Delete"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermission="['ai:image:remove']"
        >
          删除
        </el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table
      v-loading="loading"
      :data="imageList"
      @selection-change="handleSelectionChange"
      :show-overflow-tooltip="true"
    >
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="用户" align="center" prop="userId" fixed="left">
        <template #default="scope">
          <span>{{ userOption.find(item => item.userId === scope.row.userId)?.nickName }}</span>
        </template>
      </el-table-column>
      <el-table-column label="提供商" align="center" prop="provider" fixed="left">
        <template #default="scope">
          <dict-tag :options="ai_provider" :value="scope.row.provider" />
        </template>
      </el-table-column>
      <el-table-column label="模型" align="center" prop="model" width="180" fixed="left" />
      <el-table-column label="提示词" align="center" prop="prompt" width="200" />
      <el-table-column label="图片" align="center" prop="picUrl" width="110px">
        <template #default="{ row }">
          <image-preview :src="row.picUrl" :width="80" :height="80" />
        </template>
      </el-table-column>
      <el-table-column label="宽度" align="center" prop="width" />
      <el-table-column label="高度" align="center" prop="height" />
      <el-table-column label="生成状态" align="center" prop="generateStatus" width="100">
        <template #default="scope">
          <dict-tag :options="ai_generate_status" :value="scope.row.generateStatus" />
        </template>
      </el-table-column>
      <el-table-column label="是否发布" align="center" prop="isPublic">
        <template #default="scope">
          <el-switch
            v-model="scope.row.isPublic"
            :active-value="YesNo.YES"
            :inactive-value="YesNo.NO"
            @change="handleUpdatePublicStatusChange(scope.row)"
            :disabled="scope.row.generateStatus !== GenerateStatus.SUCCESS"
            v-hasPermission="['ai:image:edit']"
          />
        </template>
      </el-table-column>
      <el-table-column label="创建时间" align="center" prop="createTime" width="170px">
        <template #default="scope">
          <span>{{ parseTime(scope.row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="完成时间" align="center" prop="finishTime" width="170px">
        <template #default="scope">
          <span>{{ parseTime(scope.row.finishTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="错误信息" align="center" prop="errorMessage" width="200px">
        <template #default="scope">
          <span v-if="scope.row.errorMessage">{{ scope.row.errorMessage }}</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        align="center"
        class-name="small-padding fixed-width"
        width="100"
        fixed="right"
      >
        <template #default="scope">
          <el-button
            link
            type="primary"
            icon="Delete"
            @click="handleDelete(scope.row)"
            v-hasPermission="['ai:image:remove']"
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
  </div>
</template>

<script setup name="ImageManager">
import { getCurrentInstance, reactive, ref, toRefs } from 'vue'
import { useDict } from '@/utils/dict'
import { listImage, updateImage, delImage } from '@/api/ai/console/image'
import { optionSelect as getUserOptionSelect } from '@/api/system/user'
import { YesNo } from '@/enums/system'
import { GenerateStatus } from '@/enums/ai'

const { proxy } = getCurrentInstance()
const { ai_generate_status, ai_provider, sys_yes_no } = useDict(
  'ai_generate_status',
  'ai_provider',
  'sys_yes_no',
)

const imageList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const multiple = ref(true)
const total = ref(0)
const dateRange = ref([])
const userOption = ref([])

const data = reactive({
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    userId: null,
    provider: null,
    generateStatus: null,
    isPublic: null,
  },
})

const { queryParams } = toRefs(data)

/** 查询AI 绘画列表 */
function getList() {
  loading.value = true
  listImage(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
    imageList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  dateRange.value = []
  proxy.resetForm('queryRef')
  handleQuery()
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.id)
  multiple.value = !selection.length
}

/** 删除按钮操作 */
function handleDelete(row) {
  const _ids = row.id || ids.value
  proxy.$modal
    .confirm('是否确认删除AI 绘画编号为"' + _ids + '"的数据项？')
    .then(() => {
      return delImage(_ids)
    })
    .then(() => {
      getList()
      proxy.$modal.msgSuccess('删除成功')
    })
    .catch(() => {})
}

/** 更新图片公开状态 */
function handleUpdatePublicStatusChange(row) {
  // 修改状态的二次确认
  const text = row.isPublic === YesNo.YES ? '公开' : '私有'
  proxy.$modal
    .confirm('确认要' + text + '该图片吗？')
    .then(() => {
      return updateImage({
        id: row.id,
        isPublic: row.isPublic,
      })
    })
    .then(() => {
      getList()
      proxy.$modal.msgSuccess(text + '成功')
    })
    .catch(() => {
      row.isPublic = row.isPublic === YesNo.YES ? YesNo.NO : YesNo.YES
    })
}

/** 获取用户下拉列表 */
function getUserOption() {
  getUserOptionSelect().then(response => {
    userOption.value = response.data
  })
}

getList()
getUserOption()
</script>
