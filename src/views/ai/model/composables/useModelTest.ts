import { reactive, ref } from 'vue';
import { AiModelTypeEnum } from '@/enums/ai';
import { testModel } from '@/api/ai/model';
import type { ModelTestResult, ModelVO } from '@/api/ai/model/types';
import type { ModelTestState } from '../types';

/**
 * 模型连通性测试
 * <p>
 * 向量模型与对话模型的探活结果口径不同，这里统一转换为弹窗状态，
 * 页面只负责列表交互与弹窗渲染。
 */
export function useModelTest() {
  const testing = ref<number | string | null>(null);

  const testResult = reactive<ModelTestState>({
    visible: false,
    title: '连通性测试',
    type: 'success',
    summary: '',
    hint: '',
    content: '',
    latencyMs: 0,
    promptTokens: 0,
    completionTokens: 0,
    finishReason: '',
    vectorDimension: 0,
    expectedDimension: 0,
    dimensionMatched: true
  });

  const handleTest = async (row: Partial<ModelVO>) => {
    const label = row.modelName || row.modelKey || '当前模型';
    const isEmbedding = row.modelType === AiModelTypeEnum.EMBEDDING;
    const startAt = Date.now();
    testing.value = row.modelId!;
    try {
      // 向量模型走 /embeddings 探活，对话模型走 /chat/completions，提示词只对后者有意义
      const res = await testModel(row.modelId!, isEmbedding ? '连通性测试' : '你好，请用一句话介绍你自己');
      const result: ModelTestResult = res.data;
      if (isEmbedding) {
        const actual = result?.vectorDimension ?? 0;
        const expected = result?.expectedDimension ?? 0;
        const matched = actual > 0 && actual === expected;
        Object.assign(testResult, {
          visible: true,
          title: `连通性测试 · ${label}`,
          type: matched ? 'success' : 'warning',
          summary: actual > 0 ? `连通正常，返回向量维度 ${actual}` : '接口连通正常，但未返回向量数据',
          hint:
            actual > 0
              ? matched
                ? '接口地址、密钥与模型标识均可正常访问，实际维度与配置一致，可以直接用于知识库。'
                : `实际返回 ${actual} 维，与配置的 ${expected || '未配置'} 维不一致。虽然调用可达，但创建知识库会失败，请修正「向量维度」后重试。`
              : '接口可访问，但没有返回向量。请确认模型标识填写的是向量模型，而不是对话模型。',
          content: '',
          latencyMs: result?.latencyMs ?? Date.now() - startAt,
          promptTokens: result?.promptTokens ?? 0,
          completionTokens: 0,
          finishReason: '',
          vectorDimension: actual,
          expectedDimension: expected,
          dimensionMatched: matched || actual === 0
        });
        return;
      }
      const content = (result?.content || '').trim();
      const completionTokens = result?.completionTokens ?? 0;
      const emptyHint =
        result?.finishReason === 'LENGTH'
          ? '模型输出达到「最大输出 Token」上限，正文很可能在推理阶段就被截断。建议调大该模型的「最大输出」后重试。'
          : completionTokens > 0
            ? `模型已产生 ${completionTokens} 个输出 Token，但正文为空，通常是思考型模型把内容全部放在了推理过程中。建议调大「最大输出」后重试。`
            : '接口调用成功，但模型没有返回任何内容。请确认该模型是否支持纯文本对话，以及模型标识是否填写正确。';
      Object.assign(testResult, {
        visible: true,
        title: `连通性测试 · ${label}`,
        type: content ? 'success' : 'warning',
        summary: content ? '连通正常，模型已返回内容' : '接口连通正常，但模型未返回正文',
        hint: content ? '接口地址、密钥与模型标识均可正常访问，该模型可以直接用于对话。' : emptyHint,
        content,
        latencyMs: result?.latencyMs ?? Date.now() - startAt,
        promptTokens: result?.promptTokens ?? 0,
        completionTokens,
        finishReason: result?.finishReason || '',
        vectorDimension: 0,
        expectedDimension: 0,
        dimensionMatched: true
      });
    } catch (e: any) {
      Object.assign(testResult, {
        visible: true,
        title: `连通性测试 · ${label}`,
        type: 'error',
        summary: '连通失败，模型未正常响应',
        hint: isEmbedding
          ? `${e?.message || '调用失败'}。请检查厂商接口地址是否可访问、密钥是否有效，以及模型标识是否为该厂商的向量模型。`
          : `${e?.message || '调用失败'}。请检查厂商接口地址是否可访问、密钥是否有效，以及模型标识是否与该厂商一致。`,
        content: '',
        latencyMs: Date.now() - startAt,
        promptTokens: 0,
        completionTokens: 0,
        finishReason: '',
        vectorDimension: 0,
        expectedDimension: 0,
        dimensionMatched: true
      });
    } finally {
      testing.value = null;
    }
  };

  return { testing, testResult, handleTest };
}
