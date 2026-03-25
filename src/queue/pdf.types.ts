export interface GeneratePdfJob {
  templates: {
    templatePath: string;
    payload: any;
  }[];
}