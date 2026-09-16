<template>
  <div class="image-main">
    <!-- 图片列表 -->
    <div class="image-main-list" v-loading="loading">
      <div v-for="image in imageList" :key="image.id" class="image-main-card">
        <!-- 状态 + 操作栏 -->
        <div class="image-main-card-header">
          <div class="image-main-card-status">
            <el-tag v-if="image?.generateStatus === GenerateStatus.IN_PROGRESS">生成中</el-tag>
            <el-tag v-else-if="image?.generateStatus === GenerateStatus.SUCCESS" type="success">
              已完成
            </el-tag>
            <el-tag v-else-if="image?.generateStatus === GenerateStatus.FAIL" type="danger">
              异常
            </el-tag>
          </div>

          <div class="image-main-card-actions">
            <el-tooltip content="下载" placement="top">
              <el-button text :icon="Download" @click="handleCardAction('download', image)" />
            </el-tooltip>
            <el-tooltip content="重新生成" placement="top">
              <el-button
                text
                :icon="RefreshRight"
                @click="handleCardAction('regeneration', image)"
              />
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button text :icon="Delete" @click="handleCardAction('delete', image)" />
            </el-tooltip>
            <el-tooltip content="详情" placement="top">
              <el-button text :icon="More" @click="handleCardAction('more', image)" />
            </el-tooltip>
          </div>
        </div>

        <!-- 图片预览 -->
        <div
          class="image-main-card-body"
          v-loading="image.generateStatus === GenerateStatus.IN_PROGRESS"
        >
          <image-preview
            v-if="image?.generateStatus !== GenerateStatus.FAIL"
            :src="image.picUrl"
            width="100%"
            height="100%"
          />
          <div v-else class="image-main-card-error">
            {{ image?.errorMessage }}
          </div>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <div class="image-main-footer">
      <pagination
        v-show="total > 0"
        :total="total"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        @pagination="getImageList"
      />
    </div>

    <!-- 图片详情的抽屉 -->
    <el-drawer v-model="showDrawer" title="图片详细" @close="handleDrawerClose">
      <div v-loading="detailLoading">
        <div class="image-main-detail-preview">
          <image-preview :src="detailData.picUrl" width="100%" height="100%" />
        </div>
        <el-descriptions title="基础信息" :column="1" :label-width="100" border>
          <el-descriptions-item label="提交时间">
            {{ parseTime(detailData.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="完成时间">
            {{ parseTime(detailData.finishTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="模型">
            {{ detailData.model }}
          </el-descriptions-item>
          <el-descriptions-item label="图片分辨率">
            {{ detailData.width }}x{{ detailData.height }}
          </el-descriptions-item>
          <el-descriptions-item label="提示词">
            <div class="image-main-detail-text">{{ detailData.prompt }}</div>
          </el-descriptions-item>
          <el-descriptions-item label="图片地址">
            <div class="image-main-detail-url">{{ detailData.picUrl }}</div>
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { getCurrentInstance, onMounted, onUnmounted, reactive, ref } from 'vue'
import { getMyImageList, getMyImageListByIds, getMyImage, deleteMyImage } from '@/api/ai/image'
import { GenerateStatus } from '@/enums/ai'
import { Delete, Download, More, RefreshRight } from '@element-plus/icons-vue'

const { proxy } = getCurrentInstance()

const total = ref(0)
const imageList = ref([])
const loading = ref(false)
const inProgressImageMap = ref({})
const inProgressTimer = ref()

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
})

// 图片详情相关
const showDrawer = ref(false)
const detailData = ref({})
const detailLoading = ref(false)

const getImageList = async () => {
  try {
    loading.value = true
    const response = await getMyImageList(queryParams)
    imageList.value = response.rows
    total.value = response.total

    const waitImages = {}
    imageList.value.forEach(item => {
      if (item.generateStatus === GenerateStatus.IN_PROGRESS) {
        waitImages[item.id] = item
      }
    })
    inProgressImageMap.value = waitImages

    if (Object.keys(waitImages).length > 0) {
      startPolling()
    }
  } finally {
    loading.value = false
  }
}

const startPolling = () => {
  if (!inProgressTimer.value) {
    inProgressTimer.value = setInterval(refreshWatchImages, 1000 * 5)
  }
}

const stopPolling = () => {
  if (inProgressTimer.value) {
    clearInterval(inProgressTimer.value)
    inProgressTimer.value = null
  }
}

const refreshWatchImages = async () => {
  const imageIds = Object.keys(inProgressImageMap.value)
  if (imageIds.length === 0) {
    stopPolling()
    return
  }

  const { data: list } = await getMyImageListByIds(imageIds)
  const newWatchImages = {}
  list.forEach(image => {
    if (image.generateStatus === GenerateStatus.IN_PROGRESS) {
      newWatchImages[image.id] = image
    } else {
      const index = imageList.value.findIndex(oldImage => image.id === oldImage.id)
      if (index >= 0) {
        imageList.value[index] = image
      }
    }
  })
  inProgressImageMap.value = newWatchImages

  if (Object.keys(newWatchImages).length === 0) {
    stopPolling()
  }
}

const handleRegeneration = () => {
  proxy.$modal.msg('该功能还在开发中，请耐心等待')
}

const handleCardAction = (type, imageDetail) => {
  if (type === 'more') {
    showDrawer.value = true
    getImageDetail(imageDetail.id)
  } else if (type === 'delete') {
    proxy.$modal
      .confirm('是否删除照片?')
      .then(() => {
        return deleteMyImage(imageDetail.id)
      })
      .then(() => {
        proxy.$modal.msgSuccess('删除成功')
        getImageList()
      })
      .catch(() => {})
  } else if (type === 'download') {
    if (imageDetail.generateStatus === GenerateStatus.IN_PROGRESS) {
      proxy.$modal.msgError('照片还未生成完成,无法下载')
      return
    }
    if (imageDetail.generateStatus === GenerateStatus.FAIL) {
      proxy.$modal.msgError('照片生成失败,无法下载')
      return
    }
    proxy.download.resource(imageDetail.picUrl)
  } else if (type === 'regeneration') {
    handleRegeneration(imageDetail)
  }
}

const getImageDetail = async imageId => {
  detailLoading.value = true
  const { data } = await getMyImage(imageId)
  detailData.value = data
  detailLoading.value = false
}

const handleDrawerClose = () => {
  showDrawer.value = false
}

defineExpose({ getImageList })

onMounted(() => {
  getImageList()
})

onUnmounted(() => {
  stopPolling()
})
</script>

<style lang="scss" scoped>
.image-main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  width: 100%;
  background-color: var(--el-bg-color-page);

  .image-main-list {
    // 使用 Grid 自适应布局：每张卡片最小 20rem，自动填满容器，宽度不足时换行
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr));
    align-content: start;
    gap: 1rem;
    flex: 1;
    overflow: auto;
    padding: 1rem;
    padding-bottom: 80px;
  }

  .image-main-card {
    padding: 1rem;
    border-radius: var(--el-border-radius-base);
    background-color: var(--el-bg-color);
    border: 1px solid var(--el-border-color);
    transition: box-shadow 0.2s;
    min-width: 0;

    &:hover {
      box-shadow: var(--el-box-shadow-light);
    }

    .image-main-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .image-main-card-actions {
        display: flex;

        .el-button {
          padding: 6px;
          margin: 0;
        }
      }
    }

    .image-main-card-body {
      margin-top: 1rem;
      border-radius: var(--el-border-radius-base);
      overflow: hidden;
      background-color: var(--el-bg-color-page);
    }

    .image-main-card-error {
      color: var(--el-color-danger);
      margin-top: 0.5rem;
      font-size: 0.875rem;
      word-break: break-all;
    }
  }

  .image-main-footer {
    display: flex;
    align-items: center;
    justify-content: center;
    padding-bottom: 15px;
    width: 100%;
    flex-shrink: 0;
    background-color: var(--el-bg-color);
  }

  .image-main-detail-preview {
    margin-bottom: 1.25rem;
    border-radius: var(--el-border-radius-base);
    overflow: hidden;
  }

  .image-main-detail-text {
    word-break: break-word;
  }

  .image-main-detail-url {
    word-break: break-all;
    font-size: 0.75rem;
  }
}
</style>
