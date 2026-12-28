<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    width="680px"
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
      <el-row>
        <el-col :span="12">
          <el-form-item label="所属厂商" prop="providerId">
            <el-select v-model="form.providerId" placeholder="请选择厂商" style="width: 100%">
              <el-option v-for="item in providers" :key="item.providerId" :label="item.providerName" :value="item.providerId" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="模型类型" prop="modelType">
            <el-select v-model="form.modelType" style="width: 100%" @change="emit('model-type-change', $event)">
              <el-option v-for="item in modelTypes" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="显示名称" prop="modelName">
        <el-input v-model="form.modelName" placeholder="如 DeepSeek Chat" />
      </el-form-item>
      <el-form-item label="模型标识" prop="modelKey">
        <el-input v-model="form.modelKey" placeholder="如 deepseek-chat" />
      </el-form-item>
      <el-row v-if="form.modelType !== AiModelTypeEnum.EMBEDDING">
        <el-col :span="12">
          <el-form-item label="上下文长度">
            <el-input-number v-model="form.contextWindow" controls-position="right" :min="0" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="最大输出">
            <el-input-number v-model="form.maxTokens" controls-position="right" :min="0" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col v-if="form.modelType !== AiModelTypeEnum.EMBEDDING" :span="12">
          <el-form-item label="默认温度">
            <el-input-number v-model="form.temperature" controls-position="right" :min="0" :max="2" :step="0.1" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="form.modelType === AiModelTypeEnum.EMBEDDING ? 24 : 12">
          <el-form-item label="排序">
            <el-input-number v-model="form.sortOrder" controls-position="right" :min="0" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="12">
          <el-form-item>
            <template #label>
              <span class="form-label">
                <el-tooltip
                  content="按千 Token 计价，用于调用日志的成本统计；如 0.002 表示每千 Token 0.002 元"
                  placement="top"
                  :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
                >
                  <el-icon><question-filled /></el-icon>
                </el-tooltip>
                输入价格
              </span>
            </template>
            <el-input-number
              v-model="form.inputPrice"
              controls-position="right"
              :min="0"
              :precision="6"
              :step="0.001"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item>
            <template #label>
              <span class="form-label">
                <el-tooltip
                  content="输出 Token 的千 Token 单价；向量模型通常没有输出费用，填 0 即可"
                  placement="top"
                  :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
                >
                  <el-icon><question-filled /></el-icon>
                </el-tooltip>
                输出价格
              </span>
            </template>
            <el-input-number
              v-model="form.outputPrice"
              controls-position="right"
              :min="0"
              :precision="6"
              :step="0.001"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item v-if="form.modelType === AiModelTypeEnum.EMBEDDING" prop="dimension">
        <template #label>
          <span>
            <el-tooltip content="须与模型实际输出维度一致，创建知识库时会校验；填错会导致分片写入失败" placement="top">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
            向量维度
          </span>
        </template>
        <el-input-number v-model="form.dimension" controls-position="right" :min="1" :max="8192" :step="1" style="width: 200px" />
      </el-form-item>
      <el-form-item v-if="form.modelType !== AiModelTypeEnum.EMBEDDING" label="能力开关">
        <el-checkbox v-model="form.supportStream" true-value="1" false-value="0">流式输出</el-checkbox>
        <el-checkbox v-model="form.supportTool" true-value="1" false-value="0">工具调用</el-checkbox>
        <el-checkbox v-model="form.supportVision" true-value="1" false-value="0">多模态</el-checkbox>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="form.status">
          <el-radio v-for="dict in statusOptions" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="handleSubmit">确 定</el-button>
        <el-button @click="emit('cancel')">取 消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="ModelFormDialog" lang="ts">
import { nextTick, ref, watch } from 'vue';
import { AiModelTypeEnum } from '@/enums/ai';
import type { ModelForm } from '@/api/ai/model/types';
import type { ProviderVO } from '@/api/ai/provider/types';
import type { DictOption } from '../types';

interface Props {
  modelValue: boolean;
  title: string;
  providers: ProviderVO[];
  modelTypes: DictOption[];
  statusOptions: DictOption[];
  rules: Record<string, any>;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  submit: [];
  cancel: [];
  'model-type-change': [value: string];
}>();

const form = defineModel<ModelForm>('form', { required: true });

const formRef = ref<ElFormInstance>();

watch(
  () => props.modelValue,
  visible => {
    if (visible) {
      nextTick(() => formRef.value?.clearValidate());
    }
  }
);

const handleSubmit = () => {
  formRef.value?.validate(valid => {
    if (valid) {
      emit('submit');
    }
  });
};
</script>

<style lang="scss" scoped>
.form-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
