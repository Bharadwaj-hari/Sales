
import { VikiTable } from "../Table"


export const expmptable = (props: any) => {
  return <VikiTable
    data={[
      { id: 1, name: 'John Doe', email: 'john@example.com', age: 32 },
      { id: 2, name: 'Jane Smith', email: 'jane@example.com', age: 28 },
      // more data...
    ]}
    columns={[
      { key: 'id', label: 'ID', sortable: true },
      { key: 'name', label: 'Name', sortable: true },
      { key: 'email', label: 'Email', sortable: true },
      { key: 'age', label: 'Age', sortable: true },
    ]}
    pageSize={5}
    striped
    hoverEffect
    title="Example Table"
    className="p-4"
  />
}