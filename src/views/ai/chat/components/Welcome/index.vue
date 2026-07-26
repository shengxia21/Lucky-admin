<template>
  <div class="chat-welcome">
    <div class="chat-welcome-content">
      <img :src="logo" class="chat-welcome-logo" alt="Lucky-AI" />
      <h1 class="chat-welcome-title">你好，欢迎使用Lucky-AI</h1>
    </div>
  </div>
</template>

<script setup>
import logo from '@/assets/logo/logo.png'
</script>

<style lang="scss" scoped>
.chat-welcome {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;

  .chat-welcome-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;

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
  }
}
</style>
