<template>
  <div class="chat-welcome">
    <div class="chat-welcome-stack">
      <!-- 标题区（绝对定位于输入框上方，不影响输入框的垂直居中） -->
      <div class="chat-welcome-header">
        <img :src="logo" class="chat-welcome-logo" alt="Lucky-AI" />
        <h1 class="chat-welcome-title">你好，欢迎使用 Lucky-AI</h1>
      </div>
      <!-- 输入区（垂直居中锚点） -->
      <div class="chat-welcome-footer">
        <chat-footer />
      </div>
    </div>
  </div>
</template>

<script setup>
import logo from '@/assets/logo/logo.png'
import ChatFooter from '../Footer/index.vue'
</script>

<style lang="scss" scoped>
.chat-welcome {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;

  .chat-welcome-stack {
    position: relative;
    width: 100%;
    max-width: 774px;
  }

  .chat-welcome-header {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    margin-bottom: 36px;
    text-align: center;

    .chat-welcome-logo {
      display: block;
      width: 80px;
      height: 80px;
      margin: 0 auto 24px;
      border-radius: 16px;
    }

    .chat-welcome-title {
      margin: 0;
      font-size: 22px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      line-height: 1.4;
      text-align: center;
    }
  }

  .chat-welcome-footer {
    width: 100%;
  }
}
</style>
