export interface JobSearchState {
  keyword: string;
  page: number;
}

export const initialJobSearchState: JobSearchState = {
  keyword: "",
  page: 1,
};
