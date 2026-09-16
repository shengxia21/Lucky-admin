import { readFileSync } from 'node:fs'

import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'

// 自动导入 API 的全局变量清单，由 unplugin-auto-import 生成（配置见 vite/plugins/auto-import.js）
// 项目里 ref/computed/useRoute/useDict 等 API 都不写 import，缺这份清单会被 no-undef 大面积误报
const AUTO_IMPORT_GLOBALS_FILE = new URL('./.eslint-auto-import-globals.json', import.meta.url)

/**
 * 读取自动导入全局变量清单
 * @returns {Record<string, boolean|string>} 形如 { ref: 'readonly', computed: 'readonly' }
 */
function loadAutoImportGlobals() {
  try {
    return JSON.parse(readFileSync(AUTO_IMPORT_GLOBALS_FILE, 'utf-8')).globals ?? {}
  } catch {
    // 清单是构建时生成的，首次克隆或删除后需跑一次 dev/build 才能重建
    console.warn(
      '[eslint] 未找到 .eslint-auto-import-globals.json，请先执行一次 pnpm dev 或 pnpm run build:prod 生成，否则自动导入的 API 会被误报为未定义'
    )
    return {}
  }
}

export default [
  // 一、全局忽略：构建产物、依赖、静态资源、自动生成的文件与编辑器/工具目录（global ignores 必须单独成块）
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'public/**',
      'html/**',
      '**/*.min.js',
      '.eslint-auto-import-globals.json',
      // 以下目录已在 .gitignore 中，属编辑器与工具自己的数据，不参与项目 lint
      '.idea/**',
      '.vscode/**',
      '.trae/**',
      '.qoder/**',
      '.codebuddy/**',
      '.workbuddy/**',
      '.claude/**',
      '.agents/**'
    ]
  },

  // 二、JS 与 Vue 通用：官方推荐规则（只含真实错误级规则，不含任何格式规则）
  {
    ...js.configs.recommended,
    name: 'lucky/js-recommended',
    files: ['**/*.{js,mjs,cjs,vue}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module'
    }
  },

  // 三、Vue 3 essential 规则集（错误级规则，含 Vue2 废弃 API 检测，如 vue/no-deprecated-filter）
  ...pluginVue.configs['flat/essential'],

  // 四、构建脚本与配置文件：Node 环境全局变量（process、__dirname、console 等）
  {
    files: ['vite/**/*.js', '*.config.js', 'eslint.config.js'],
    languageOptions: {
      globals: { ...globals.node }
    }
  },

  // 五、src 源码：浏览器环境 + ES 内置对象 + 自动导入 API 的全局变量
  {
    files: ['src/**/*.{js,vue}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.es2025, ...loadAutoImportGlobals() }
    },
    rules: {
      // 事件回调常带用不到的形参，形参、catch 变量与下划线开头的变量不判未使用
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_' }],
      // 单文件组件大量以 index.vue 命名，多单词组件名规则暂不启用
      'vue/multi-word-component-names': 'off'
    }
  }
]
