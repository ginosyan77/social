import axios, { AxiosRequestConfig, AxiosResponse } from "axios";
import { useEffect, useState } from "react";
import { Axios } from "../api";
import { IResponse } from "../../types";

export function useHttp<T = unknown>(url:string, options: AxiosRequestConfig) {
    
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState("");
    const [data, setData] = useState<T | null>(null);

    const refetch = async () => {
        try {
            setLoading(true);
            setError("");
            const response: AxiosResponse<IResponse<T>> = await Axios(url, options);
            setData(response.data.payload);
       
        }catch (err) {
            if(axios.isAxiosError(err)) {
                setError(err.response?.data.message || "Request Failed");
            }
        }finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        refetch();
    },[])

    return {loading, error, data, refetch};
}