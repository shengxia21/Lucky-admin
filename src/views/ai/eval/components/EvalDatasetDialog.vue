<template>
  <el-dialog
    v-model="visible"
    :title="title"
    width="640px"
    append-to-body
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
      <el-form-item label="数据集名称" prop="datasetName">
        <el-input v-model="form.datasetName" placeholder="如 员工手册回归集" />
      </el-form-item>
      <el-form-item label="评测目标" prop="targetType">
        <el-radio-group v-model="form.targetType" @change="emit('target-change', String($event))">
          <el-radio v-for="dict in targetDict" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="form.targetType === AiEvalTargetEnum.AGENT" label="被测智能体" prop="agentId">
        <el-select v-model="form.agentId" placeholder="请选择智能体" style="width: 100%" @change="emit('agent-change', $event)">
          <el-option
            v-for="item in agentSelectOptions"
            :key="item.id"
            :label="item.name"
            :value="item.id"
            :disabled="item.unavailable"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="form.targetType === AiEvalTargetEnum.RAG" label="被测知识库" prop="kbId">
        <el-select v-model="form.kbId" placeholder="请选择知识库" style="width: 100%">
          <el-option
            v-for="item in kbSelectOptions"
            :key="item.id"
            :label="item.name"
            :value="item.id"
            :disabled="item.unavailable"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="场景" prop="scene">
        <template #label>
          <span class="form-label">
            <el-tooltip placement="top" :content="sceneTip" :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
            场景
          </span>
        </template>
        <el-input v-model="form.scene" placeholder="如 chat / rag / agent" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="form.description" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item label="状态">
        <el-radio-group v-model="form.status">
          <el-radio v-for="dict in statusDict" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
        </el-radio-group>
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

<script setup name="EvalDatasetDialog" lang="ts">
import { nextTick, ref, watch } from 'vue';
import { AiEvalTargetEnum } from '@/enums/ai';
import type { EvalDatasetForm } from '@/api/ai/eval/types';
import type { DictOption, TargetOption } from '../types';

interface Props {
  title: string;
  agentSelectOptions: TargetOption[];
  kbSelectOptions: TargetOption[];
  sceneTip: string;
  targetDict: DictOption[];
  statusDict: DictOption[];
  rules: Record<string, any>;
}

defineProps<Props>();

const emit = defineEmits<{
  submit: [];
  cancel: [];
  'target-change': [value: string];
  'agent-change': [value?: number | string];
}>();

const visible = defineModel<boolean>('visible', { required: true });
const form = defineModel<EvalDatasetForm>('form', { required: true });

const formRef = ref<ElFormInstance>();

watch(
  visible,
  value => {
    if (value) {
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
