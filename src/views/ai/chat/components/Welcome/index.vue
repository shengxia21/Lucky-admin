<template>
  <div class="chat-welcome">
    <div class="chat-welcome-content">
      <img :src="logo" class="chat-welcome-logo" alt="Lucky-AI" />
      <h1 class="chat-welcome-title">你好，欢迎使用Lucky-AI</h1>
      <p class="chat-welcome-desc">点击左侧新建对话，有任何问题都可以向我提问</p>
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

  .chat-welcome-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    user-select: none;

    .chat-welcome-logo {
      width: 80px;
      height: 80px;
      margin-bottom: 24px;
      border-radius: 16px;
    }

    .chat-welcome-title {
      margin: 0;
      font-size: 22px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      line-height: 1.4;
    }

    .chat-welcome-desc {
      margin: 12px 0 0;
      font-size: 14px;
      color: var(--el-text-color-placeholder);
      line-height: 1.6;
    }
  }
}
</style>
