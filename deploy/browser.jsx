import { hydrateRoot } from "react-dom/client";
import { View } from "./view";
const props = JSON.parse(document.getElementById("data").textContent);
const root = hydrateRoot(document.getElementById("app"), <View {...props} />);
window.addEventListener("popstate", () =>
  root.render(
    <View
      {...props}
      service={new URL(location.href).searchParams.get("service")}
    />,
  ),
);
