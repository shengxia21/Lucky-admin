/**
 * AI 模块枚举
 * <p>
 * 与后端 com.lucky.ai.enums 以及 sys_dict_type 中的 ai_* 字典一一对应：
 * 字典负责下拉与标签展示，这里负责业务判断与表单默认值，避免页面里出现裸字符串。
 */

/**
 * 模型能力类型，对应字典 ai_model_type
 */
export enum AiModelTypeEnum {
  /**
   * 对话模型
   */
  CHAT = 'chat',
  /**
   * 向量模型
   */
  EMBEDDING = 'embedding',
  /**
   * 重排模型（规划中，当前无调用链）
   */
  RERANK = 'rerank',
  /**
   * 绘图模型（规划中，当前无调用链）
   */
  IMAGE = 'image'
}

/**
 * 工具接入方式，对应字典 ai_tool_type
 */
export enum AiToolTypeEnum {
  /**
   * 通过 HTTP 调用外部接口
   */
  HTTP = 'http',
  /**
   * 本地 Bean 方法
   */
  LOCAL = 'local',
  /**
   * MCP 服务提供的工具
   */
  MCP = 'mcp'
}

/**
 * 工具风险等级，对应字典 ai_tool_risk
 */
export enum AiToolRiskEnum {
  /**
   * 只读查询，直接执行
   */
  LOW = 'low',
  /**
   * 可回滚写操作，执行并记录
   */
  MEDIUM = 'medium',
  /**
   * 不可逆或对外发送，必须人工确认
   */
  HIGH = 'high'
}

/**
 * 工具调用审批状态，对应字典 ai_approval_status
 */
export enum AiApprovalStatusEnum {
  /**
   * 待审批
   */
  PENDING = 'pending',
  /**
   * 审批通过，待执行
   */
  APPROVED = 'approved',
  /**
   * 已拒绝
   */
  REJECTED = 'rejected',
  /**
   * 审批后执行成功
   */
  EXECUTED = 'executed',
  /**
   * 审批后执行失败
   */
  FAILED = 'failed'
}

/**
 * MCP 服务传输方式，对应字典 ai_mcp_transport
 */
export enum AiMcpTransportEnum {
  /**
   * Streamable HTTP，连接远程服务
   */
  HTTP = 'http',
  /**
   * 标准输入输出，拉起本地子进程
   */
  STDIO = 'stdio'
}

/**
 * 配额主体，对应字典 ai_quota_subject
 */
export enum AiQuotaSubjectEnum {
  /**
   * 整个平台共用额度
   */
  GLOBAL = 'global',
  /**
   * 按部门限额
   */
  DEPT = 'dept',
  /**
   * 按用户限额
   */
  USER = 'user'
}

/**
 * 配额周期，对应字典 ai_quota_period
 */
export enum AiQuotaPeriodEnum {
  /**
   * 每日零点重置
   */
  DAILY = 'daily',
  /**
   * 每月一号零点重置
   */
  MONTHLY = 'monthly'
}

/**
 * 评测目标类型，对应字典 ai_eval_target
 */
export enum AiEvalTargetEnum {
  /**
   * 知识库问答，考察检索与生成
   */
  RAG = 'rag',
  /**
   * 智能体，考察含工具调用的完整链路
   */
  AGENT = 'agent',
  /**
   * 通用对话，只测模型本身
   */
  CHAT = 'chat'
}

/**
 * 评测批次状态，对应字典 ai_eval_run_status
 */
export enum AiEvalRunStatusEnum {
  /**
   * 运行中，页面需轮询
   */
  RUNNING = 'running',
  /**
   * 已完成
   */
  FINISHED = 'finished',
  /**
   * 已取消，保留已执行用例的明细
   */
  CANCELLED = 'cancelled',
  /**
   * 执行失败
   */
  FAILED = 'failed'
}

/**
 * 评测单条结果，对应字典 ai_eval_passed
 */
export enum AiEvalPassedEnum {
  /**
   * 通过
   */
  PASSED = '1',
  /**
   * 未通过
   */
  FAILED = '0'
}

/**
 * 可授权资源类型，对应字典 ai_resource_type
 */
export enum AiResourceTypeEnum {
  /**
   * 模型
   */
  MODEL = 'model',
  /**
   * 智能体
   */
  AGENT = 'agent',
  /**
   * 知识库
   */
  KB = 'kb'
}

/**
 * 授权对象类型，对应字典 ai_grant_subject
 */
export enum AiGrantSubjectEnum {
  /**
   * 角色，批量维护的首选粒度
   */
  ROLE = 'role',
  /**
   * 用户，用于临时放开
   */
  USER = 'user'
}
