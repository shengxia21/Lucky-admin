<template>
  <div class="image-aside">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" require-asterisk-position="right">
      <!-- 模型选择 -->
      <el-form-item label="生成模型" prop="modelId">
        <el-select v-model="form.modelId" placeholder="请选择生成图片模型">
          <el-option
            v-for="item in modelOption"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>

      <!-- 提示词 -->
      <el-form-item label="提示词" prop="prompt">
        <el-input
          v-model="form.prompt"
          type="textarea"
          :rows="4"
          placeholder="请输入想要生成的图片描述内容"
          :maxlength="1200"
          show-word-limit
          resize="none"
        />
      </el-form-item>

      <!-- 尺寸选择 -->
      <el-form-item label="图片分辨率" prop="size">
        <div class="image-aside-size-presets">
          <el-button
            v-for="size in modelSize"
            :key="size.value"
            :type="isSizeActive(size.value) ? 'primary' : 'default'"
            @click="selectSize(size.value)"
          >
            {{ size.label }}
          </el-button>
        </div>
        <div class="image-aside-size-custom">
          <el-input
            v-model="form.width"
            type="number"
            placeholder="宽度"
            :min="1"
          />
          <span class="image-aside-size-divider">×</span>
          <el-input
            v-model="form.height"
            type="number"
            placeholder="高度"
            :min="1"
          />
        </div>
      </el-form-item>

      <!-- 提示词扩展 -->
      <el-form-item label="智能扩写" prop="promptExtend" label-position="left">
        <el-switch v-model="form.promptExtend" />
      </el-form-item>

      <!-- 生成按钮 -->
      <el-form-item>
        <el-button
          type="primary"
          size="large"
          round
          :loading="drawIn"
          :disabled="form.prompt.length === 0"
          @click="validateForm"
          style="width: 100%;"
        >
          {{ drawIn ? '生成中' : '生成内容' }}
        </el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { optionSelect as getModelOptionSelect } from '@/api/ai/console/model'
import { AiModelTypeEnum, modelSize } from '@/views/ai/utils/aiConstant'
import { generateImage } from '@/api/ai/image'

const { proxy } = getCurrentInstance()

const modelOption = ref([]) // 模型列表
const drawIn = ref(false) // 生成中状态

const data = reactive({
  form: {
    modelId: '',
    prompt: '',
    width: '',
    height: '',
    promptExtend: false
  },
  rules: {
    modelId: [{ required: true, message: '请选择生成图片模型', trigger: 'change' }],
    prompt: [{ required: true, message: '请输入提示词', trigger: 'blur' }]
  }
})

const { form, rules } = toRefs(data)

const emits = defineEmits(['onComplete'])

// 判断尺寸预设按钮是否激活
const isSizeActive = (sizeValue) => {
  return `${form.value.width}*${form.value.height}` === sizeValue
}

// 点击预设尺寸
const selectSize = (sizeValue) => {
  const [w, h] = sizeValue.split('*').map(Number)
  form.value.width = w
  form.value.height = h
}

// 校验表单参数
const validateForm = async () => {
  await proxy.$refs["formRef"].validate()
  if (!form.value.width || !form.value.height) {
    proxy.$modal.msgError('请选择或输入图片宽度和高度')
    return
  }
  await proxy.$modal.confirm('确认生成内容?')
  await handleGenerateImage()
}

/** 生成图片 */
const handleGenerateImage = async () => {
  try {
    drawIn.value = true
    proxy.$modal.msg("正在生成,请稍后查看!")

    const request = {
      modelId: form.value.modelId,
      prompt: form.value.prompt,
      width: Number(form.value.width),
      height: Number(form.value.height),
      options: {
        promptExtend: form.value.promptExtend
      }
    }
    await generateImage(request)
    form.value.prompt = ''
    form.value.width = ''
    form.value.height = ''
    emits('onComplete')
  } finally {
    drawIn.value = false
  }
}

/** 组件挂载的时候 */
onMounted(async() => {
  // 获取模型列表
  const response = await getModelOptionSelect(AiModelTypeEnum.IMAGE)
  modelOption.value = response.data
  // 初始化模型ID为第一个模型
  if (modelOption.value.length > 0) {
    form.value.modelId = modelOption.value[0].id
  }
})
</script>

<style lang="scss" scoped>
.image-aside {
  padding: 1.25rem;
  height: 100%;
  overflow: auto;
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */

  &::-webkit-scrollbar {
    display: none; /* Chrome/Safari */
  }

  .image-aside-size-presets {
    > button {
      width: 100px;
      margin-left: 0;
      margin-top: 10px;
      margin-right: 10px;
    }
  }

  .image-aside-size-custom {
    display: flex;
    align-items: center;
    margin-top: 16px;

    :deep(.el-input) {
      width: 145px;
    }

    .image-aside-size-divider {
      margin: 0 10px;
      color: #909399;
      font-size: 16px;
    }
  }
}
</style>
