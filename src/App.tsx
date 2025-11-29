import { useState } from "react";
import { CameraCanvas } from "./camera";
import type { CameraHelper } from "./utils/camera-helper";

function App() {
  const [cameraHelper, setCameraHelper] = useState<CameraHelper | null>(null);

  const handleCameraInitialized = (helper: CameraHelper) => {
    console.log("Camera initialized successfully!");
    setCameraHelper(helper);

    // You can now access the camera helper for custom rendering
    // or to get the FBO texture for further processing
  };

  const handleError = (error: Error) => {
    console.error("Camera error:", error);
    alert(`Camera initialization failed: ${error.message}`);
  };

  return <CameraCanvas />;
}

export default App;
