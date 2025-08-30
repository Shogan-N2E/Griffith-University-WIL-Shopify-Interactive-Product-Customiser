import { authenticate } from "../shopify.server";

import Canvas from "../utils/Canvas";

export const loader = async({ request }) => {
  await authenticate.admin(request);

  return null;
}

export default function Customiser() {
  return <Canvas />;
}
