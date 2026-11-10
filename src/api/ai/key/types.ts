export interface KeyVO extends BaseEntity {
  keyId: number | string;
  providerId: number | string;
  providerName: string;
  keyName: string;
  maskedKey: string;
  status: string;
  remark: string;
}

export interface KeyForm {
  keyId?: number | string;
  providerId?: number | string;
  keyName: string;
  apiKey?: string;
  status: string;
  remark: string;
}

export interface KeyQuery extends PageQuery {
  providerId?: number | string;
  keyName?: string;
}
