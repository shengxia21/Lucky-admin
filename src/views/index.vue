<template>
  <div class="home">
    <section class="hero-panel">
      <div class="hero-copy">
        <h1>Lucky 控制台</h1>
        <p>企业级后台管理系统，集成 Sa-Token、MyBatis-Plus、SpringDoc、Hutool、OSS 等组件</p>
      </div>
    </section>
  </div>
</template>

<script setup name="Index" lang="ts"></script>

<style lang="scss" scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.hero-panel {
  border-radius: 28px;
  border: 1px solid var(--app-surface-border);
  background:
    radial-gradient(circle at top left, rgba(53, 109, 255, 0.16), transparent 30%),
    var(--app-surface-bg);
  box-shadow: var(--app-shadow-sm);
  backdrop-filter: blur(18px);
  padding: 30px;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  gap: 14px;

  h1 {
    margin: 0;
    font-size: clamp(30px, 4vw, 46px);
    line-height: 1.06;
    letter-spacing: -0.04em;
    color: var(--app-text-title);
  }

  p {
    margin: 0;
    max-width: 760px;
    color: var(--app-text-muted);
    font-size: 15px;
    line-height: 1.8;
  }
}

@media (max-width: 640px) {
  .hero-panel {
    padding: 20px;
    border-radius: 22px;
  }
}

html.dark {
  .hero-panel {
    background:
      radial-gradient(circle at top left, rgba(53, 109, 255, 0.18), transparent 30%),
      var(--app-surface-bg);
  }
}
</style>
