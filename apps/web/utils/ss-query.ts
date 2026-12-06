import type { AxiosError } from "axios";
import type { GetServerSideProps, GetServerSidePropsContext } from "next";
import type { AnyObject, ApiError } from "types";
import { parseapierror } from "./error";

export const ssquery =
  <T extends AnyObject>(
    fn: (ctx: GetServerSidePropsContext) => Promise<{ props: T }>
  ): GetServerSideProps =>
  async (ctx) => {
    try {
      const response = await fn(ctx);

      return response;
    } catch (e) {
      const error = e as AxiosError<ApiError>;

      const { status } = parseapierror(error);

      if (status === 404) return { notFound: true };

      throw e;
    }
  };
