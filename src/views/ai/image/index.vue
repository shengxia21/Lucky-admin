<template>
  <div class="image-page">
    <div class="image-page-sidebar">
      <image-aside ref="asideRef" @onComplete="handleComplete" />
    </div>
    <div class="image-page-content">
      <!-- 顶部导航 -->
      <image-header class="image-page-header" />
      <image-main ref="imageMainRef" />
    </div>
  </div>
</template>

<script setup name="Image">
import { ref } from 'vue'
import ImageHeader from './components/Header/index.vue'
import ImageAside from './components/Aside/index.vue'
import ImageMain from './components/Main/index.vue'

const asideRef = ref()
const imageMainRef = ref()

/** 生成图片完成后，刷新图片列表 */
const handleComplete = () => {
  imageMainRef.value.getImageList()
}
</script>

<style lang="scss" scoped>
.image-page {
  display: flex;
  width: 100%;
  height: 100%;
  background-color: var(--el-bg-color-page);

  .image-page-sidebar {
    width: 378px;
    flex-shrink: 0;
    background-color: var(--el-bg-color);
  }

  .image-page-content {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;

    .image-page-header {
      flex-shrink: 0;
    }
  }
}
</style>
