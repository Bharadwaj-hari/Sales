import React, { FC } from "react";
<<<<<<< HEAD:apps/front-end/src/Components/button/__docs__/example.tsx
import Button, { ButtonProps } from "../Button"; 
=======
import Button, { ButtonProps } from "../button"; 
>>>>>>> e695981 (initial commit for boilerplate):apps/front-end/src/Components/commonComponents/button/__docs__/example.tsx

const Example: FC<ButtonProps> = (props) => {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
      }}
    >
      <Button {...props} />
    </div>
  );
};

export default Example;
