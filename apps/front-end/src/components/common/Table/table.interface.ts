export interface TableColumn {
  initialWidth?: number;
  render?: any;
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  
}

export interface TableProps {
  data: Record<string, any>[];
  columns: TableColumn[];
  pageSize?: number;
  className?: string;
  striped?: boolean;
  hoverEffect?: boolean;
   stripeColor?:string,
  hoverColor?:string;
  title:string;
}