<!-- message 加载页面 -->
<template>
  <div class="message-loading-container" ref="containerRef">
    <el-skeleton :rows="skeletonRows" animated />
  </div>
</template>

<script setup>
const containerRef = ref(null)
const skeletonRows = ref(10)

// 计算 skeleton 行数以铺满容器
const calcSkeletonRows = () => {
  if (containerRef.value) {
    const height = containerRef.value.clientHeight
    const rowHeight = 40
    const rows = Math.floor(height / rowHeight)
    skeletonRows.value = Math.max(1, rows - 1) // 留一行更美观
  }
}

onMounted(() => {
  nextTick(calcSkeletonRows)
})
</script>

<style lang="scss" scoped>
.message-loading-container {
  padding: 30px;
}
</style>
