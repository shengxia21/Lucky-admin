<template>
  <AuthShell kicker="Welcome Back" title="登录工作台" subtitle="使用当前账号体系登录到业务工作台。">
    <el-form ref="loginRef" :model="loginForm" :rules="loginRules" class="auth-form" @submit.prevent>
      <el-form-item prop="username">
        <el-input
          v-model="loginForm.username"
          type="text"
          size="large"
          auto-complete="off"
          :placeholder="$t('login.username')"
          @keyup.enter="handleLogin"
        >
          <template #prefix><svg-icon icon-class="user" class="auth-input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item prop="password">
        <el-input
          v-model="loginForm.password"
          type="password"
          size="large"
          auto-complete="off"
          :placeholder="$t('login.password')"
          @keyup.enter="handleLogin"
        >
          <template #prefix><svg-icon icon-class="password" class="auth-input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item v-if="captchaEnabled" prop="code">
        <div class="auth-captcha-row">
          <el-input
            v-model="loginForm.code"
            size="large"
            auto-complete="off"
            :placeholder="$t('login.code')"
            @keyup.enter="handleLogin"
          >
            <template #prefix><svg-icon icon-class="validCode" class="auth-input-icon" /></template>
          </el-input>
          <button type="button" class="auth-captcha-box" title="点击刷新验证码" @click="getCode">
            <img v-if="codeUrl" :src="codeUrl" alt="验证码" />
            <span v-else>点击刷新</span>
          </button>
        </div>
      </el-form-item>

      <div class="auth-form-meta">
        <el-checkbox v-model="loginForm.rememberMe">{{ $t('login.rememberPassword') }}</el-checkbox>
        <router-link v-if="register" class="auth-link" :to="'/register'">
          {{ $t('login.switchRegisterPage') }}
        </router-link>
      </div>

      <el-button :loading="loading" size="large" type="primary" class="auth-submit-button" @click.prevent="handleLogin">
        <span v-if="!loading">{{ $t('login.login') }}</span>
        <span v-else>{{ $t('login.logging') }}</span>
      </el-button>
    </el-form>

    <div class="social-block">
      <div class="social-divider"><span>第三方登录</span></div>
      <div class="social-actions">
        <el-tooltip v-for="item in socials" :key="item.key" :content="item.label" placement="bottom">
          <button type="button" class="social-button" :aria-label="item.label" @click="doSocialLogin(item.key)">
            <svg-icon :icon-class="item.key" />
          </button>
        </el-tooltip>
      </div>
    </div>
  </AuthShell>
</template>

<script setup lang="ts">
import { to } from 'await-to-js';
import { useI18n } from 'vue-i18n';
import { getCodeImg } from '@/api/login';
import { authRouterUrl } from '@/api/system/social/auth';
import { LoginData } from '@/api/types';
import AuthShell from '@/components/AuthShell/index.vue';
import { HttpStatus } from '@/enums/RespEnum';
import { useUserStore } from '@/store/modules/user';

const userStore = useUserStore();
const router = useRouter();
const { t } = useI18n();

const socials = computed(() => [
  { key: 'wechat', label: t('login.social.wechat') },
  { key: 'maxkey', label: t('login.social.maxkey') },
  { key: 'topiam', label: t('login.social.topiam') },
  { key: 'gitee', label: t('login.social.gitee') },
  { key: 'github', label: t('login.social.github') }
]);

const loginForm = ref<LoginData>({
  username: 'admin',
  password: 'admin123',
  rememberMe: false,
  code: '',
  uuid: ''
} as LoginData);

const loginRules: ElFormRules = {
  username: [
    {
      required: true,
      trigger: 'blur',
      message: t('login.rule.username.required')
    }
  ],
  password: [
    {
      required: true,
      trigger: 'blur',
      message: t('login.rule.password.required')
    }
  ],
  code: [
    {
      required: true,
      trigger: 'change',
      message: t('login.rule.code.required')
    }
  ]
};

const codeUrl = ref('');
const loading = ref(false);
const captchaEnabled = ref(true);
const register = ref(false);
const redirect = ref('/');
const loginRef = ref<ElFormInstance>();

watch(
  () => router.currentRoute.value,
  (newRoute: any) => {
    redirect.value = newRoute.query && newRoute.query.redirect && decodeURIComponent(newRoute.query.redirect);
  },
  { immediate: true }
);

const handleLogin = () => {
  loginRef.value?.validate(async (valid: boolean, fields: any) => {
    if (valid) {
      loading.value = true;
      if (loginForm.value.rememberMe) {
        localStorage.setItem('username', String(loginForm.value.username));
        localStorage.setItem('rememberMe', String(loginForm.value.rememberMe));
      } else {
        localStorage.removeItem('username');
        localStorage.removeItem('rememberMe');
      }
      localStorage.removeItem('password');
      const [err] = await to(userStore.login(loginForm.value));
      if (!err) {
        const redirectUrl = redirect.value || '/';
        await router.push(redirectUrl);
        loading.value = false;
      } else {
        loading.value = false;
        if (captchaEnabled.value) {
          await getCode();
        }
      }
    } else {
      console.log('error submit!', fields);
    }
  });
};

const getCode = async () => {
  const res = await getCodeImg();
  const { data } = res;
  captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
  if (captchaEnabled.value) {
    loginForm.value.code = '';
    codeUrl.value = 'data:image/gif;base64,' + data.img;
    loginForm.value.uuid = data.uuid;
  }
};

const getLoginData = () => {
  const username = localStorage.getItem('username');
  const rememberMe = localStorage.getItem('rememberMe');
  localStorage.removeItem('password');
  loginForm.value = {
    username: username === null ? String(loginForm.value.username) : username,
    password: username === null ? String(loginForm.value.password) : '',
    rememberMe: rememberMe === 'true'
  } as LoginData;
};

const doSocialLogin = (type: string) => {
  authRouterUrl(type).then((res: any) => {
    if (res.code === HttpStatus.SUCCESS) {
      window.location.href = res.data;
    } else {
      ElMessage.error(res.msg);
    }
  });
};

onMounted(() => {
  getCode();
  getLoginData();
});
</script>

<style lang="scss" scoped>
.auth-form {
  margin-top: 24px;

  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-input__wrapper) {
    min-height: 46px;
    padding: 1px 14px;
    border-radius: 12px;
    background: var(--app-elevated-soft-bg);
    box-shadow: 0 0 0 1px var(--app-surface-border) inset;
    transition: box-shadow 0.2s ease;
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow:
      0 0 0 1px var(--app-accent-strong) inset,
      0 0 0 4px var(--app-accent-soft);
  }

  :deep(.el-checkbox__label) {
    color: var(--app-text-muted);
    font-size: 13px;
  }
}

.auth-input-icon {
  color: var(--app-text-muted);
  font-size: 16px;
}

.auth-captcha-row {
  display: flex;
  gap: 10px;
  width: 100%;

  :deep(.el-input) {
    flex: 1;
    min-width: 0;
  }
}

.auth-captcha-box {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 118px;
  height: 46px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--app-surface-border);
  border-radius: 12px;
  background: var(--app-elevated-soft-bg);
  color: var(--app-text-muted);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.2s ease;

  &:hover {
    border-color: var(--app-accent-strong);
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.auth-form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 0 18px;

  .auth-link {
    color: var(--app-accent-strong);
    font-size: 13px;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

.auth-submit-button {
  width: 100%;
  height: 46px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.04em;
  box-shadow: 0 12px 24px rgba(64, 158, 255, 0.22);
}

.social-block {
  margin-top: 20px;
}

.social-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--app-text-muted);
  font-size: 12px;

  &::before,
  &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--app-surface-border);
  }

  span {
    white-space: nowrap;
  }
}

.social-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 12px;
}

.social-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid var(--app-surface-border);
  border-radius: 12px;
  background: var(--app-elevated-soft-bg);
  color: var(--app-text-muted);
  font-size: 18px;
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
}

@media (max-width: 520px) {
  .auth-captcha-box {
    width: 104px;
  }
}

@media (max-height: 720px) {
  .auth-form {
    margin-top: 16px;

    :deep(.el-form-item) {
      margin-bottom: 14px;
    }

    :deep(.el-input__wrapper) {
      min-height: 44px;
    }
  }

  .auth-captcha-box {
    height: 44px;
  }

  .auth-form-meta {
    margin-bottom: 16px;
  }

  .auth-submit-button {
    height: 44px;
  }

  .social-block {
    margin-top: 16px;
  }

  .social-button {
    width: 36px;
    height: 36px;
    font-size: 16px;
  }
}
</style>
