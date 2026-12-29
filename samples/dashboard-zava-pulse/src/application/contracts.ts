export interface ISite {
  id: string;
  url: string;
  title: string;
}

export interface IHttpResult<T> {
  value: T;
  etag?: string;
  serverDate?: string;
}

export interface ISharePointTransport {
  request<T>(path: string, options?: RequestInit): Promise<IHttpResult<T>>;
}

export interface INavigation {
  read(): 'overview' | 'decision';
  write(view: 'overview' | 'decision'): void;
  subscribe(listener: () => void): () => void;
}

export interface IApplicationProps {
  site: ISite;
  transport: ISharePointTransport;
  navigation?: INavigation;
  layout?: 'container' | 'viewport';
  userKey?: string;
}

export interface ISetupStatus {
  ready: boolean;
  canProvision: boolean;
  state: 'new' | 'partial' | 'running' | 'ready';
  missing: string[];
}

export class StorageError extends Error {
  public constructor(message: string, public readonly lists: string[] = []) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'StorageError';
  }
}

export interface IRecord {
  id: number;
  key: string;
  name: string;
}

export interface IPortfolio extends IRecord {
  start: string;
  end: string;
  currency: string;
  opening: number;
  shock: number;
  budget: number;
}

export interface IValuation extends IRecord {
  date: string;
  portfolio: number;
  benchmark: number;
}

export interface ISleeve extends IRecord {
  contribution: number;
  limit: number | undefined;
  liquid: number;
  cash: boolean;
  target: boolean;
}

export interface IRegion extends IRecord {
  longitude: number;
  latitude: number;
}

export interface IAllocation extends IRecord {
  regionId: number;
  sleeveId: number;
  weight: number;
}

export interface IMovement extends IRecord {
  date: string;
  amount: number;
  kind: string;
}

export interface IDataset {
  portfolio: IPortfolio;
  valuations: IValuation[];
  sleeves: ISleeve[];
  regions: IRegion[];
  allocations: IAllocation[];
  movements: IMovement[];
  readAt: Date;
}

export type IPerformanceData = Pick<IDataset, 'portfolio' | 'valuations' | 'readAt'>;
export type ICapitalData = IPerformanceData & Pick<IDataset, 'movements'>;
export type IAttributionData = IPerformanceData & Pick<IDataset, 'sleeves'>;
export type DetailScope = 'performance' | 'capital' | 'attribution' | 'full';
export type IDetailData =
  | { scope: 'performance'; data: IPerformanceData }
  | { scope: 'capital'; data: ICapitalData }
  | { scope: 'attribution'; data: IAttributionData }
  | { scope: 'full'; data: IDataset };

export interface IProgress {
  step: string;
  completed: number;
  total: number;
}

export class SharePointError extends Error {
  public constructor(
    message: string,
    public readonly status: number,
    public readonly correlation?: string
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'SharePointError';
  }
}

export function blocksSnapshot(error: unknown): boolean {
  return error instanceof StorageError || (error instanceof SharePointError && [401, 403, 404].indexOf(error.status) >= 0);
}

export function errorMessage(error: unknown): string {
  if (error instanceof SharePointError && [401, 403, 404].indexOf(error.status) >= 0) {
    const message = error.status === 404 ? 'A required SharePoint resource is missing or inaccessible. Check permissions or restore the original resource.' :
      'SharePoint access could not be verified. Sign in with an authorized account or ask the site owner to check your permissions.';
    return `${message}${error.correlation ? ` Request: ${error.correlation}.` : ''}`;
  }
  return error instanceof Error ? error.message : String(error);
}
