import axios, { type AxiosError } from "axios";
import { toast } from "react-toastify";
import type { ApiError } from "types";
import { parse_api_error } from "../utils/error";

export const api = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:2300"}/api`,
  timeout: 15_000
});

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError<ApiError>) => {
    if (typeof window === "undefined") return Promise.reject(error);

    const { errors } = parse_api_error(error);

    errors.forEach((error) => void toast.error(error.message));

    return Promise.reject(error);
  }
);
