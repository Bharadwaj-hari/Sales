export const styleTemplate: {
    startY: number;  // The starting Y position of the table
    theme: 'striped' | 'grid' | 'plain';  // Restrict theme to valid types
    styles: {
      fontSize: number;  // Font size for the table text
      cellPadding: number;  // Padding inside cells
    };
  } = {
    startY: 50,
    theme: 'grid',  // You can change it to 'grid' or 'plain'
    styles: {
      fontSize: 10,
      cellPadding: 1,
    },
  };
  