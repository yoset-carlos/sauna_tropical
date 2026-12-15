import type { AxiosError } from 'axios';

export type ErrorApi = AxiosError<{
    error?: { message?: string };
    message?: string;
}>;
