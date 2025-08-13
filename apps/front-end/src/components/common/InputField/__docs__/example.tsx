import React, { useState } from "react";
import InputField from "../InputField";

export default function Example() {
  const [input, setInput] = useState("");

  return (
    <div className="max-w-xs mx-auto mt-8">
      <InputField
        label="Full Name"
        required
        value={input}
        onChange={e => setInput(e.target.value)}
        placeholder="Enter your name"
        name="fullname"
        id="fullname"
        autoFocus
      />
      <p className="mt-2 text-sm text-gray-500">
        Value: <span className="font-mono">{input}</span>
      </p>
    </div>
  );
}
