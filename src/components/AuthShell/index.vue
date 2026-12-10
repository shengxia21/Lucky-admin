<template>
  <div class="auth-page">
    <div class="auth-toolbar">
      <el-tooltip :content="isDark ? '切换到浅色模式' : '切换到深色模式'" placement="bottom">
        <button type="button" class="tool-button" aria-label="切换主题" @click="toggleDark()">
          <el-icon>
            <Sunny v-if="isDark" />
            <Moon v-else />
          </el-icon>
        </button>
      </el-tooltip>
      <div class="tool-button tool-button--lang">
        <lang-select />
      </div>
    </div>

    <main class="auth-card">
      <section class="auth-brand">
        <div class="brand-top">
          <span class="brand-logo"><img :src="logo" alt="Lucky-Vue" /></span>
          <span class="brand-name">Lucky-Vue</span>
        </div>

        <div class="brand-main">
          <p class="brand-kicker">Enterprise AI Workspace</p>
          <h1>企业级 AI 应用底座</h1>
          <p class="brand-desc">让 AI 能力接得进、管得住、算得清。</p>
          <ul class="brand-points">
            <li v-for="point in highlights" :key="point">
              <span class="point-dot"></span>
              <span>{{ point }}</span>
            </li>
          </ul>
        </div>

        <p class="brand-foot">Sa-Token · MyBatis-Plus · Vue 3 · Element Plus</p>
      </section>

      <section class="auth-panel">
        <header class="panel-head">
          <div class="panel-brand">
            <span class="brand-logo"><img :src="logo" alt="Lucky-Vue" /></span>
            <span class="brand-name">Lucky-Vue</span>
          </div>
          <p class="auth-kicker">{{ kicker }}</p>
          <h2>{{ title }}</h2>
          <p class="panel-sub">{{ subtitle }}</p>
        </header>

        <slot />
      </section>
    </main>

    <footer class="auth-footer">Copyright © 2025-2026 爱摸鱼的小芋 All Rights Reserved.</footer>
  </div>
</template>

<script setup lang="ts">
import logo from '@/assets/logo/logo.svg';

defineProps<{
  kicker: string;
  title: string;
  subtitle: string;
}>();

const highlights = ['统一身份与细粒度权限', '多模型接入与场景路由', '知识库与智能体编排'];
const isDark = useDark({
  storageKey: 'useDarkKey',
  valueDark: 'dark',
  valueLight: 'light'
});
const toggleDark = useToggle(isDark);
</script>

<style lang="scss" scoped>
.auth-page {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  justify-content: safe center;
  gap: 18px;
  min-height: 100vh;
  min-height: 100dvh;
  padding: 64px 24px 32px;
  background:
    radial-gradient(760px 460px at 6% -6%, var(--app-shell-spot-1), transparent 62%),
    radial-gradient(620px 420px at 102% 104%, var(--app-shell-spot-2), transparent 58%), var(--app-shell-bg);
}

.auth-toolbar {
  position: fixed;
  top: 22px;
  right: 26px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 10px;
}

.tool-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid var(--app-surface-border);
  border-radius: 12px;
  background: var(--app-surface-bg);
  color: var(--app-text-muted);
  font-size: 16px;
  cursor: pointer;
  transition:
    color 0.2s ease,
    border-color 0.2s ease,
    background-color 0.2s ease;

  &:hover {
    border-color: var(--app-accent-strong);
    background: var(--app-accent-soft);
    color: var(--app-accent-strong);
  }

  &--lang {
    :deep(.lang-select--style) {
      width: 16px;
      height: 16px;
      color: inherit;
    }
  }
}

.auth-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 424px;
  width: min(1000px, 100%);
  overflow: hidden;
  border: 1px solid var(--app-surface-border);
  border-radius: 24px;
  background: var(--app-surface-bg);
  box-shadow: var(--app-shadow-lg);
}

.auth-brand {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 44px;
  padding: 42px 42px 34px;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  color: #e8efff;
  background:
    radial-gradient(560px 340px at 12% 0%, rgba(64, 158, 255, 0.3), transparent 66%),
    radial-gradient(420px 300px at 100% 100%, rgba(34, 193, 164, 0.14), transparent 62%),
    linear-gradient(155deg, #0b1220 0%, #0d1a30 55%, #0a1120 100%);

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
    background-size: 34px 34px;
    -webkit-mask-image: radial-gradient(circle at 30% 18%, #000 0%, transparent 76%);
    mask-image: radial-gradient(circle at 30% 18%, #000 0%, transparent 76%);
    pointer-events: none;
  }

  > * {
    position: relative;
    z-index: 1;
  }
}

.brand-top,
.panel-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 8px 20px rgba(2, 8, 23, 0.28);

  img {
    display: block;
    width: 26px;
    height: 26px;
  }
}

.brand-name {
  color: inherit;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.brand-kicker {
  margin: 0 0 14px;
  color: rgba(147, 183, 255, 0.9);
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.brand-main {
  h1 {
    margin: 0;
    color: #f8fbff;
    font-size: clamp(28px, 3vw, 36px);
    line-height: 1.24;
    letter-spacing: -0.02em;
  }
}

.brand-desc {
  margin: 14px 0 0;
  color: rgba(203, 218, 244, 0.82);
  font-size: 14px;
  line-height: 1.8;
}

.brand-points {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 30px 0 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    color: rgba(219, 231, 250, 0.86);
    font-size: 13px;
  }
}

.point-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #6ea8ff;
  box-shadow: 0 0 0 4px rgba(110, 168, 255, 0.16);
}

.brand-foot {
  margin: 0;
  color: rgba(148, 172, 212, 0.6);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.auth-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  justify-content: safe center;
  padding: 38px 38px 32px;
  background: var(--app-surface-bg);
}

.panel-brand {
  display: none;
}

.auth-kicker {
  margin: 0 0 10px;
  color: var(--app-accent-strong);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.panel-head {
  h2 {
    margin: 0;
    color: var(--app-text-title);
    font-size: 26px;
    letter-spacing: -0.02em;
  }
}

.panel-sub {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 13px;
  line-height: 1.7;
}

.auth-footer {
  color: var(--app-text-muted);
  font-size: 12px;
  letter-spacing: 0.04em;
  text-align: center;
}

@media (max-height: 720px) and (min-width: 921px) {
  .auth-page {
    padding: 36px 20px 20px;
    gap: 12px;
  }

  .auth-panel {
    padding: 30px 34px 26px;
  }

  .auth-brand {
    gap: 30px;
    padding: 30px 36px 26px;
  }

  .brand-kicker {
    margin-bottom: 10px;
  }

  .brand-main h1 {
    font-size: clamp(24px, 2.6vw, 30px);
  }

  .brand-desc {
    margin-top: 10px;
    line-height: 1.7;
  }

  .brand-points {
    gap: 10px;
    margin-top: 20px;
  }
}

@media (max-width: 920px) {
  .auth-page {
    padding: 72px 18px 32px;
  }

  .auth-card {
    grid-template-columns: 1fr;
    width: min(440px, 100%);
  }

  .auth-brand {
    display: none;
  }

  .auth-panel {
    padding: 34px 28px 30px;
  }

  .panel-brand {
    display: flex;
    margin-bottom: 24px;

    .brand-logo {
      width: 36px;
      height: 36px;
      border: 1px solid var(--app-surface-border);
      border-radius: 11px;
      background: var(--app-elevated-soft-bg);
      box-shadow: none;

      img {
        width: 24px;
        height: 24px;
      }
    }

    .brand-name {
      color: var(--app-text-title);
    }
  }
}

@media (max-width: 520px) {
  .auth-page {
    padding: 64px 12px 24px;
  }

  .auth-toolbar {
    top: 14px;
    right: 14px;
  }

  .auth-panel {
    padding: 28px 20px 24px;
  }
}
</style>
