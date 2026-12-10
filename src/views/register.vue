<template>
  <AuthShell kicker="Create Account" title="创建账号" subtitle="创建新的业务工作台账号，接入当前系统权限与登录体系。">
    <el-form ref="registerRef" :model="registerForm" :rules="registerRules" class="auth-form" @submit.prevent>
      <el-form-item prop="username">
        <el-input
          v-model="registerForm.username"
          type="text"
          size="large"
          auto-complete="off"
          :placeholder="$t('register.username')"
        >
          <template #prefix><svg-icon icon-class="user" class="auth-input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item prop="password">
        <el-input
          v-model="registerForm.password"
          type="password"
          size="large"
          auto-complete="off"
          :placeholder="$t('register.password')"
          @keyup.enter="handleRegister"
        >
          <template #prefix><svg-icon icon-class="password" class="auth-input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item prop="confirmPassword">
        <el-input
          v-model="registerForm.confirmPassword"
          type="password"
          size="large"
          auto-complete="off"
          :placeholder="$t('register.confirmPassword')"
          @keyup.enter="handleRegister"
        >
          <template #prefix><svg-icon icon-class="password" class="auth-input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item v-if="captchaEnabled" prop="code">
        <div class="auth-captcha-row">
          <el-input
            v-model="registerForm.code"
            size="large"
            auto-complete="off"
            :placeholder="$t('register.code')"
            @keyup.enter="handleRegister"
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
        <span class="auth-tip">注册后将返回登录页继续完成认证</span>
        <router-link class="auth-link" :to="'/login'">{{ $t('register.switchLoginPage') }}</router-link>
      </div>

      <el-button
        :loading="loading"
        size="large"
        type="primary"
        class="auth-submit-button"
        @click.prevent="handleRegister"
      >
        <span v-if="!loading">{{ $t('register.register') }}</span>
        <span v-else>{{ $t('register.registering') }}</span>
      </el-button>
    </el-form>
  </AuthShell>
</template>

<script setup lang="ts">
import { to } from 'await-to-js';
import { useI18n } from 'vue-i18n';
import { getCodeImg, register } from '@/api/login';
import { RegisterForm } from '@/api/types';
import AuthShell from '@/components/AuthShell/index.vue';

const router = useRouter();
const { t } = useI18n();

const registerForm = ref<RegisterForm>({
  username: '',
  password: '',
  confirmPassword: '',
  code: '',
  uuid: '',
  userType: 'sys_user'
});

const equalToPassword = (rule: any, value: string, callback: any) => {
  if (registerForm.value.password !== value) {
    callback(new Error(t('register.rule.confirmPassword.equalToPassword')));
  } else {
    callback();
  }
};

const registerRules: ElFormRules = {
  username: [
    {
      required: true,
      trigger: 'blur',
      message: t('register.rule.username.required')
    },
    {
      min: 2,
      max: 20,
      message: t('register.rule.username.length', { min: 2, max: 20 }),
      trigger: 'blur'
    }
  ],
  password: [
    {
      required: true,
      trigger: 'blur',
      message: t('register.rule.password.required')
    },
    {
      min: 5,
      max: 20,
      message: t('register.rule.password.length', { min: 5, max: 20 }),
      trigger: 'blur'
    },
    {
      pattern: /^[^<>"'|\\]+$/,
      message: t('register.rule.password.pattern', {
        strings: '< > " \' \\ |'
      }),
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    {
      required: true,
      trigger: 'blur',
      message: t('register.rule.confirmPassword.required')
    },
    { required: true, validator: equalToPassword, trigger: 'blur' }
  ],
  code: [
    {
      required: true,
      trigger: 'change',
      message: t('register.rule.code.required')
    }
  ]
};

const codeUrl = ref('');
const loading = ref(false);
const captchaEnabled = ref(true);
const registerRef = ref<ElFormInstance>();

const handleRegister = () => {
  registerRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      loading.value = true;
      const [err] = await to(register(registerForm.value));
      if (!err) {
        const username = registerForm.value.username;
        await ElMessageBox.alert(t('register.registerSuccess', { username }), '系统提示', {
          type: 'success'
        });
        await router.push('/login');
      } else {
        loading.value = false;
        if (captchaEnabled.value) {
          getCode();
        }
      }
    }
  });
};

const getCode = async () => {
  const res = await getCodeImg();
  const { data } = res;
  captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
  if (captchaEnabled.value) {
    codeUrl.value = 'data:image/gif;base64,' + data.img;
    registerForm.value.uuid = data.uuid;
  }
};

onMounted(() => {
  getCode();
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

  .auth-tip {
    color: var(--app-text-muted);
    font-size: 13px;
  }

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

@media (max-width: 520px) {
  .auth-captcha-box {
    width: 104px;
  }

  .auth-form-meta {
    flex-direction: column;
    align-items: flex-start;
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
}
</style>
