<template>
  <div class="chat-welcome">
    <div class="welcome-content">
      <img :src="logo" class="welcome-logo" alt="Lucky-AI" />
      <h1 class="welcome-title">你好，欢迎使用Lucky-AI</h1>
      <p class="welcome-desc">点击左侧新建对话以使用我</p>
    </div>
  </div>
</template>

<script setup>
import logo from '@/assets/logo/logo.png'
</script>

<style lang="scss" scoped>
.chat-welcome {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;

  .welcome-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    user-select: none;

    .welcome-logo {
      width: 80px;
      height: 80px;
      margin-bottom: 24px;
      border-radius: 16px;
    }

    .welcome-title {
      margin: 0;
      font-size: 22px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      line-height: 1.4;
    }

    .welcome-desc {
      margin: 12px 0 0;
      font-size: 14px;
      color: var(--el-text-color-placeholder);
      line-height: 1.6;
    }
  }
}
</style>
