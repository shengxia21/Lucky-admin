<template>
  <div class="image-header">
    <h3 class="image-header-title">绘画任务</h3>
    <el-button class="image-header-btn" @click="handleViewPublic">绘画作品</el-button>
  </div>
</template>

<script setup>
import { getCurrentInstance } from 'vue'
const { proxy } = getCurrentInstance()

const handleViewPublic = () => {
  proxy.$modal.msg('该功能还未实现，作者正在连夜加载中...')
}
</script>

<style lang="scss" scoped>
.image-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.25rem;
  height: 48px;
  background-color: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color);

  .image-header-title {
    margin: 0;
    font-size: 1rem;
    color: var(--el-text-color-primary);
    white-space: nowrap;
  }
}
</style>
