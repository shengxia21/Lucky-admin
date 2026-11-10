export interface ProviderVO extends BaseEntity {
  providerId: number | string;
  providerCode: string;
  providerName: string;
  baseUrl: string;
  protocol: string;
  status: string;
  sortOrder: number;
  remark: string;
}

export interface ProviderForm {
  providerId?: number | string;
  providerCode: string;
  providerName: string;
  baseUrl: string;
  protocol: string;
  status: string;
  sortOrder: number;
  remark: string;
}

export interface ProviderQuery extends PageQuery {
  providerCode?: string;
  providerName?: string;
  status?: string;
}
