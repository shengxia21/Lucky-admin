<template>
  <el-drawer v-model="visible" :title="`评测明细 · ${run.datasetName || ''}`" size="78%" append-to-body>
    <div class="drawer-toolbar">
      <span class="drawer-tip">
        通过率 {{ run.passRate }}% · 通过 {{ run.passCount }} / {{ run.totalCount }} ·
        平均耗时 {{ run.avgLatencyMs }} ms ·
        引用命中 {{ docHitText(run) }} ·
        成本 {{ formatCost(run.totalCost) }}（单次 {{ formatCost(avgCostOf(run)) }}）
      </span>
      <el-button icon="Refresh" @click="getResults">刷新</el-button>
    </div>
    <el-table v-loading="loading" border class="data-table" :data="resultList">
      <el-table-column type="expand">
        <template #default="scope">
          <result-detail :row="scope.row" />
        </template>
      </el-table-column>
      <el-table-column label="问题" align="left" prop="question" show-overflow-tooltip />
      <el-table-column label="结果" align="center" width="100">
        <template #default="scope">
          <el-tag :type="scope.row.passed === AiEvalPassedEnum.PASSED ? 'success' : 'danger'" size="small">
            {{ scope.row.passed === AiEvalPassedEnum.PASSED ? '通过' : '未通过' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="得分" align="center" prop="score" width="90" />
      <el-table-column label="耗时" align="center" width="100">
        <template #default="scope">{{ scope.row.latencyMs }} ms</template>
      </el-table-column>
      <el-table-column label="成本" align="center" width="100">
        <template #default="scope">{{ formatCost(scope.row.cost) }}</template>
      </el-table-column>
      <el-table-column label="命中关键词" align="left" prop="hitKeywords" width="150" show-overflow-tooltip />
      <el-table-column label="未通过原因" align="left" min-width="220" show-overflow-tooltip>
        <template #default="scope">
          <span :class="{ 'reason-text': scope.row.passed !== AiEvalPassedEnum.PASSED }">
            {{ scope.row.passed === AiEvalPassedEnum.PASSED ? '—' : failReasons(scope.row).join('；') }}
          </span>
        </template>
      </el-table-column>
    </el-table>
    <pagination v-show="resultTotal > 0" v-model:page="query.pageNum" v-model:limit="query.pageSize" :total="resultTotal" @pagination="getResults" />
  </el-drawer>
</template>

<script setup name="EvalResultDrawer" lang="ts">
import { ref, watch } from 'vue';
import { AiEvalPassedEnum } from '@/enums/ai';
import { listResult } from '@/api/ai/eval';
import type { EvalResultVO, EvalRunVO } from '@/api/ai/eval/types';
import { useLoading } from '@/hooks/async/useLoading';
import { formatCost } from '@/utils/format';
import ResultDetail from './ResultDetail.vue';
import { avgCostOf, docHitText, failReasons } from '../utils/evalResult';

interface Props {
  run: Partial<EvalRunVO>;
}

const props = defineProps<Props>();

const visible = defineModel<boolean>('visible', { required: true });

const query = ref<PageQuery>({ pageNum: 1, pageSize: 10 });
const resultList = ref<EvalResultVO[]>([]);
const resultTotal = ref(0);
const { loading, withLoading } = useLoading(false);

const getResults = async () => {
  if (!props.run.runId) {
    return;
  }
  await withLoading(async () => {
    const res = await listResult(props.run.runId!, query.value);
    resultList.value = res.data?.rows;
    resultTotal.value = res.data?.total;
  });
};

watch([visible, () => props.run.runId], ([shown]) => {
  if (shown) {
    query.value.pageNum = 1;
    getResults();
  }
});
</script>

<style lang="scss" scoped>
.drawer-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.drawer-tip {
  flex: 1;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
