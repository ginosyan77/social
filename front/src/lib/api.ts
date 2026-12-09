import axios from "axios";

export const Axios = axios.create({
    // API address comes from the project-wide .env (VITE_BASE)
    baseURL: import.meta.env.VITE_BASE || "http://localhost:4002",
    withCredentials:true
})
