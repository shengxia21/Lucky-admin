import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'

export default [
  // 一、全局忽略：构建产物、依赖、静态资源与编辑器/工具目录（global ignores 必须单独成块）
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'public/**',
      'html/**',
      '**/*.min.js',
      // 以下目录已在 .gitignore 中，属编辑器与工具自己的数据，不参与项目 lint
      '.idea/**',
      '.vscode/**',
      '.trae/**',
      '.qoder/**',
      '.codebuddy/**',
      '.workbuddy/**',
      '.claude/**',
      '.agents/**',
    ],
  },

  // 二、JS 与 Vue 通用：官方推荐规则（只含真实错误级规则，不含任何格式规则）
  {
    ...js.configs.recommended,
    name: 'lucky/js-recommended',
    files: ['**/*.{js,mjs,cjs,vue}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  },

  // 三、Vue 3 essential 规则集（错误级规则，含 Vue2 废弃 API 检测，如 vue/no-deprecated-filter）
  ...pluginVue.configs['flat/essential'],

  // 四、构建脚本与配置文件：Node 环境全局变量（process、__dirname、console 等）
  {
    files: ['vite/**/*.js', '*.config.js', 'eslint.config.js'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },

  // 五、src 源码：浏览器环境 + ES 内置对象
  // Vue / Vue Router / Pinia 的 API 一律显式 import，不再配置自动导入的全局变量
  {
    files: ['src/**/*.{js,vue}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.es2025 },
    },
    rules: {
      // 事件回调常带用不到的形参，形参、catch 变量与下划线开头的变量不判未使用
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_' }],
      // 单文件组件大量以 index.vue 命名，多单词组件名规则暂不启用
      'vue/multi-word-component-names': 'off',
    },
  },
]
