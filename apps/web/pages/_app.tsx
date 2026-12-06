import "nprogress/nprogress.css";
import "@mantine/core/styles.css";
import "../styles/globals.css";
import {
  MantineProvider,
  useComputedColorScheme,
  v8CssVariablesResolver
} from "@mantine/core";
import { useMounted } from "@mantine/hooks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/next";
import type { AppProps } from "next/app";
import Head from "next/head";
import Router, { useRouter } from "next/router";
import NProgress from "nprogress";
import { useState } from "react";
import { isFirefox } from "react-device-detect";
import { Slide, ToastContainer } from "react-toastify";
import { Alert } from "../components/alert";
import { theme } from "../mantine/theme";
// import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Authenticated, Unauthenticated } from "../modules/auth/authenticate";
import { SocketHandler } from "../modules/socket/socket-handler";
import { SocketProvider } from "../modules/socket/socket-provider";
import type { PageComponent } from "../types";

Router.events.on("routeChangeStart", NProgress.start);
Router.events.on("routeChangeComplete", NProgress.done);
Router.events.on("routeChangeError", NProgress.done);

const App = ({ Component: C, pageProps }: AppProps) => {
  const Component = C as PageComponent;
  const mounted = useMounted();
  const router = useRouter();
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: Infinity,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
            retryOnMount: false,
            refetchOnMount: false
          },
          mutations: {
            retry: false
          }
        }
      })
  );

  if (!mounted) return null;

  const landing = !router.pathname.startsWith("/app");

  return (
    <QueryClientProvider client={client}>
      <Head>
        <meta
          name="viewport"
          content="minimum-scale=1, initial-scale=1, width=device-width"
        />
      </Head>

      <MantineProvider
        theme={theme}
        defaultColorScheme="auto"
        cssVariablesResolver={v8CssVariablesResolver}
      >
        {isFirefox ? (
          <Alert
            type="warning"
            message="Firefox is not supported. Use Chrome/Edge/Brave/Opera"
            wrap={false}
            style={{ marginTop: 100 }}
          />
        ) : (
          <>
            {landing ? (
              <Component {...pageProps} />
            ) : (
              <SocketProvider>
                {Component.authenticate === "yes" ? (
                  <Authenticated>
                    <Component {...pageProps} />
                  </Authenticated>
                ) : Component.authenticate === "not" ? (
                  <Unauthenticated>
                    <Component {...pageProps} />
                  </Unauthenticated>
                ) : (
                  <Component {...pageProps} />
                )}
                <SocketHandler />
              </SocketProvider>
            )}
            {process.env.NODE_ENV === "production" && <Analytics />}
            <ThemedToastContainer />
          </>
        )}
      </MantineProvider>
      {/* <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" /> */}
    </QueryClientProvider>
  );
};

const ThemedToastContainer = () => {
  const colorScheme = useComputedColorScheme("light", {
    getInitialValueInEffect: true
  });

  return (
    <ToastContainer
      position="top-right"
      autoClose={3000}
      newestOnTop={true}
      closeOnClick
      pauseOnHover={true}
      pauseOnFocusLoss={false}
      transition={Slide}
      limit={5}
      theme={colorScheme}
    />
  );
};

export default App;
