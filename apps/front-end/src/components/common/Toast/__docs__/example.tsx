import React, { useState } from "react";
import Toast from "../Toast";

export default function Example() {
  const [show, setShow] = useState(true);

  return (
    <div className="flex flex-col gap-4 items-center justify-center min-h-screen bg-gray-50">
      {show && (
        <Toast
          title="Success!"
          body="Your action was successful."
          size="big"
          variant="success"
          onClose={() => setShow(false)}
        />
      )}
      <Toast
        body="This is a warning toast."
        size="small"
        variant="warning"
      />
    </div>
  );
}
