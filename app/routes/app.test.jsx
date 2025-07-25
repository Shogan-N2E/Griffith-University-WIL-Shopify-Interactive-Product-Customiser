import { useState } from "react";
import {
  Button,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";

import SelectionToolAdmin from "../utils/SelectionToolAdmin";

export const loader = async ({ request }) => {
  // enforces authentication
  await authenticate.admin(request);

  return null;
};

function Thing() {
  const [count, setCount] = useState(0);

  const incrementCount = () => setCount(count + 1);

  return <Button onClick={incrementCount}>{count}</Button>;
}

export default function Test() {
  return (
    <>
      <Thing />
      <div>
        <SelectionToolAdmin />
      </div>
    </>
  );
}
