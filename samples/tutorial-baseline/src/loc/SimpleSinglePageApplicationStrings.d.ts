declare interface ISimpleSinglePageApplicationStrings {
  AppLocalEnvironmentSharePoint: string;
  AppSharePointEnvironment: string;
  SiteContextLabel: string;
}

declare module 'SimpleSinglePageApplicationStrings' {
  const strings: ISimpleSinglePageApplicationStrings;
  export = strings;
}