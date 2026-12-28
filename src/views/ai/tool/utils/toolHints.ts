import { AiToolTypeEnum } from '@/enums/ai';

/**
 * 各接入方式的示例与填写说明
 * <p>
 * 三种类型的参数定义与调用配置结构完全不同，示例必须跟着类型走：
 * 切换类型时直接带入对应模板，通常只需改地址、Bean、服务ID等少量字段。
 */
export interface ToolTypeHint {
  /** 参数定义示例 */
  paramsSchema: string;
  /** 调用配置示例 */
  config: string;
  /** 参数定义的补充说明 */
  paramsTip: string;
  /** 调用配置的逐项说明 */
  configTip: string[];
}

export const TOOL_HINTS: Record<string, ToolTypeHint> = {
  [AiToolTypeEnum.HTTP]: {
    paramsSchema: `[
  {"name": "orderNo", "type": "string", "description": "订单号，如 A001", "required": true}
]`,
    config: `{
  "url": "http://localhost:8080/api/order/\${orderNo}",
  "method": "GET",
  "headers": {"X-Api-Key": "test-key"}
}`,
    paramsTip: 'URL 中用到的占位参数也要在这里声明，否则模型不知道该填什么。',
    configTip: [
      'url：接口地址，支持 ${参数名} 占位',
      'method：GET / POST / PUT / DELETE / PATCH，缺省 POST',
      'headers：请求头对象，值同样支持 ${参数名}',
      '参数处理：GET / DELETE 拼到查询串，POST / PUT / PATCH 作为 JSON 请求体'
    ]
  },
  [AiToolTypeEnum.LOCAL]: {
    paramsSchema: `[
  {"name": "configKey", "type": "string", "description": "参数键名，如 sys.index.skinName", "required": true}
]`,
    config: `{
  "bean": "sysConfigService",
  "method": "selectConfigByKey"
}`,
    paramsTip: '参数名必须与目标方法的形参名完全一致，例如 selectConfigByKey(String configKey) 就填 configKey。',
    configTip: [
      'bean：Spring Bean 名称，一般是类名首字母小写，如 sysConfigService',
      'method：方法名，存在重载时按参数个数匹配',
      '调用参数按方法形参名绑定，类型自动转换，缺省参数传 null'
    ]
  },
  [AiToolTypeEnum.MCP]: {
    paramsSchema: `[
  {"name": "text", "type": "string", "description": "要回显的文本", "required": true}
]`,
    config: `{
  "serverId": 1,
  "toolName": "echo"
}`,
    paramsTip: '参数名与 MCP 工具的入参名保持一致，可先在「MCP 服务」页预览工具的入参定义。',
    configTip: [
      'serverId：MCP 服务ID，可在「MCP 服务」页查看',
      'toolName：MCP 侧真实工具名，留空时取工具编码',
      '风险等级需按工具的实际影响自行设置，高风险会走审批'
    ]
  }
};
