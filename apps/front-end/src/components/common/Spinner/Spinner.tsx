import CircularProgress from '@mui/material/CircularProgress';

const Loader = () => {
  return (
    <div className="fixed inset-0 z-[1000] bg-white/70 flex items-center justify-center">
      <CircularProgress size={60} className="text-coreColorOne" />
    </div>
  );
};

export default Loader;
