import { $, component$, useOnDocument, useStyles$ } from "@qwik.dev/core";
import {
  DocumentHeadTags,
  RouterOutlet,
  useLocation,
  useQwikRouter,
} from "@qwik.dev/router";

import { ServiceWorkerRegister } from "~/components/ServiceWorkerRegister";

import styles from "./app.css?inline";
import "./global.css";

export default component$(() => {
  useStyles$(styles);
  useQwikRouter({ viewTransition: true });
  const { url } = useLocation();

  useOnDocument(
    "qviewtransition",
    $(async (event: CustomEvent<ViewTransition>) => {
      const transition = event.detail;
      await transition.ready;

      const timing: KeyframeAnimationOptions = {
        duration: 240,
        easing: "ease-in-out",
        fill: "forwards",
      };

      document.documentElement.animate(
        [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0, transform: "scale(1.02)" },
        ],
        { ...timing, pseudoElement: "::view-transition-old(root)" },
      );
      document.documentElement.animate(
        [
          { opacity: 0, transform: "scale(0.98)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { ...timing, pseudoElement: "::view-transition-new(root)" },
      );
    }),
  );

  return (
    <>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />

        <DocumentHeadTags />

        <link rel="canonical" href={url.href} />
      </head>
      <body>
        <RouterOutlet />
        <ServiceWorkerRegister />
      </body>
    </>
  );
});
