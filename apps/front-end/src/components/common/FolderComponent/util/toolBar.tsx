import { Button } from "@mui/material";
import { Bar } from "recharts";

const Toolbar = ({ viewMode, setViewMode }) => {
    return (
      <>
        <Button>📤 Upload</Button>
        <Button>📁 New Folder</Button>
        <Button onClick={() => setViewMode('list')} style={{ fontWeight: viewMode === 'list' ? 'bold' : 'normal' }}>
          📃 List
        </Button>
        <Button onClick={() => setViewMode('grid')} style={{ fontWeight: viewMode === 'grid' ? 'bold' : 'normal' }}>
          🔲 Grid
        </Button>
      </>
    );
  };
  