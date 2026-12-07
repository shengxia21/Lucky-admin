export interface RouteVO extends BaseEntity {
  routeId: number | string;
  scene: string;
  sceneName: string;
  primaryModelId: number | string;
  primaryModelName: string;
  fallbackModelIds: string;
  fallbackModelNames: string;
  status: string;
  remark: string;
}

export interface RouteForm {
  routeId?: number | string;
  scene: string;
  sceneName: string;
  primaryModelId?: number | string;
  fallbackModelIds: string;
  status: string;
  remark: string;
}

export interface RouteQuery extends PageQuery {
  scene?: string;
  sceneName?: string;
  status?: string;
}
