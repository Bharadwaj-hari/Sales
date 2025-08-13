import { Route, Routes } from "react-router-dom";
import "./App.css";

import { Suspense } from "react";
import Loader from "./components/common/Spinner/Spinner";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import DynamicHeadElements from "./metadata";
import Joyride from 'react-joyride';
import AppRoutes from "./routes/entryPoint.routes";
/*
 * If your steps are not dynamic you can use a simple array.
 * Otherwise you can set it as a state inside your component.
 */
const steps = [
  {
    target: '#my-first-step',
    content: 'This is my awesome feature!',
  },
  {
    target: '#my-second-step',
    content: 'This another awesome feature!',
  },
];

function App() {
  return (
    <Suspense fallback={<Loader></Loader>}>
      <Joyride steps={steps} />
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={true}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      <DynamicHeadElements
        title="SalesPortal"
        description="Monitor and manage your supply chain in real time"
        author="Christy CJ"
        keywords="supply chain, dashboard, analytics"
        favicon="/viki_collapsed.png"
      />
      <AppRoutes></AppRoutes>
    </Suspense>

  );
}

export default App;
