import autoImport from 'unplugin-auto-import/vite'

export default function createAutoImport() {
  return autoImport({
    imports: [
      'vue',
      'vue-router',
      'pinia',
      {
        '@/utils/dict': ['useDict'],
        '@/utils/lucky': ['selectDictLabel']
      }
    ],
    dts: false,
    // 生成 ESLint 可识别的全局变量清单
    // 自动导入的 API（ref/computed/useRoute/useDict 等）在源码中不写 import，
    // 若不导出该清单，ESLint 的 no-undef 会把它们全部误报为未定义变量
    eslintrc: {
      enabled: true,
      filepath: './.eslint-auto-import-globals.json',
      globalsPropValue: 'readonly'
    }
  })
}
